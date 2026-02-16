import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { getOllamaModel } from '../db/settings.js';
import { getDefaultScope } from '../permissions/pathScope.js';
import { log } from '../logger.js';
import { generateStream } from '../ollama/client.js';
import { RAP_SYSTEM_PROMPT, buildUserPrompt } from '../ollama/systemPrompt.js';
import { validateRAPMessage } from '../rap/schemas.js';
import type { RAPMessage } from '../rap/types.js';

const REPAIR_PROMPT = `Your previous response was not valid JSON. Output ONLY a single valid JSON object with the RAP structure: protocol "RAP", version "1.0", session_id, and plan with goal and steps array. Every action must have "id" and each step "step_id" as UUID strings. No markdown, no text outside JSON.`;

let sender: Electron.WebContents | null = null;

export function setPlanSender(webContents: Electron.WebContents | null): void {
  sender = webContents;
}

function emitChunk(chunk: string): void {
  if (sender && !sender.isDestroyed()) sender.send('plan:chunk', chunk);
}

function emitComplete(plan: RAPMessage): void {
  if (sender && !sender.isDestroyed()) sender.send('plan:complete', plan);
}

function emitError(err: string): void {
  if (sender && !sender.isDestroyed()) sender.send('plan:error', err);
}

/** Ensure every step has step_id and action.id; fill missing fs dir from default scope. */
function normalizePlan(data: Record<string, unknown>): Record<string, unknown> {
  const plan = data.plan as { goal?: string; steps?: unknown[] };
  if (!plan?.steps || !Array.isArray(plan.steps)) return data;
  const defaultScope = getDefaultScope();
  const steps = plan.steps.map((s: unknown) => {
    const step = { ...(s as Record<string, unknown>) };
    if (!step.step_id || typeof step.step_id !== 'string') step.step_id = uuidv4();
    const action = step.action as Record<string, unknown> | undefined;
    if (action && (!action.id || typeof action.id !== 'string')) action.id = uuidv4();
    if (action?.payload && typeof action.payload === 'object') {
      const payload = action.payload as Record<string, unknown>;
      if (action.type === 'fs.search_text' || action.type === 'fs.list_dir') {
        const dir = payload.dir as { path?: string; scope_id?: string } | undefined;
        if (!dir?.path || !dir?.scope_id) {
          if (defaultScope) payload.dir = { path: defaultScope.path, scope_id: defaultScope.id };
        }
      }
    }
    return step;
  });
  return { ...data, plan: { ...plan, steps } };
}

export type ParseRAPResult =
  | { plan: RAPMessage }
  | { plan: null; parseError?: string; validationErrors?: string[] };

/**
 * Try to parse JSON from streamed text; normalize ids then validate.
 */
function parseRAPFromText(text: string): ParseRAPResult {
  let jsonStr = text.trim();
  const start = jsonStr.indexOf('{');
  const end = jsonStr.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    jsonStr = jsonStr.slice(start, end + 1);
  }
  try {
    const data = JSON.parse(jsonStr) as unknown;
    const normalized = normalizePlan(data as Record<string, unknown>);
    const result = validateRAPMessage(normalized);
    if (result.valid) return { plan: result.data };
    return { plan: null, validationErrors: result.errors };
  } catch (e) {
    const parseError = e instanceof Error ? e.message : String(e);
    return { plan: null, parseError };
  }
}

const MAX_REPAIR_ATTEMPTS = 2;

/**
 * Generate a RAP plan from user message; stream chunks to renderer; on completion validate and emit plan or re-prompt.
 * Returns the plan when valid, or null on error / invalid JSON.
 */
export async function generatePlan(sessionId: string, userMessage: string): Promise<RAPMessage | null> {
  const model = getOllamaModel();
  const userPrompt = buildUserPrompt(sessionId, userMessage);
  let fullText = '';
  let attempt = 0;
  let lastParseError: string | undefined;
  let lastValidationErrors: string[] | undefined;

  log.info('RAP generatePlan started', { sessionId, messageLength: userMessage.length, model });

  while (attempt <= MAX_REPAIR_ATTEMPTS) {
    const systemPrompt = attempt === 0 ? RAP_SYSTEM_PROMPT : REPAIR_PROMPT;
    const prompt = attempt === 0 ? userPrompt : `User request was: ${userMessage}\n\nYour previous output was invalid. Try again with valid JSON only.\n\nOutput valid RAP JSON only. Every action must have "id" (UUID string), each step "step_id" (UUID string).`;

    log.info('RAP attempt', { attempt: attempt + 1, maxAttempts: MAX_REPAIR_ATTEMPTS + 1 });
    fullText = '';

    try {
      for await (const chunk of generateStream(model, prompt, systemPrompt)) {
        fullText += chunk;
        if (attempt === 0) emitChunk(chunk);
      }

      log.info('RAP stream finished', { attempt: attempt + 1, responseLength: fullText.length });

      const parsed = parseRAPFromText(fullText);
      if (parsed.plan) {
        parsed.plan.session_id = sessionId;
        const db = getDb();
        for (const step of parsed.plan.plan.steps) {
          db.prepare(
            `INSERT INTO actions (id, session_id, step_id, type, payload_json, status) VALUES (?, ?, ?, ?, ?, 'pending')`
          ).run(
            step.action.id,
            sessionId,
            step.step_id,
            step.action.type,
            JSON.stringify(step.action)
          );
        }
        log.info('RAP plan valid and persisted', { sessionId, stepCount: parsed.plan.plan.steps.length });
        emitComplete(parsed.plan);
        return parsed.plan;
      }

      lastParseError = parsed.parseError;
      lastValidationErrors = parsed.validationErrors;
      log.warn('RAP parse/validation failed', {
        attempt: attempt + 1,
        parseError: lastParseError,
        validationErrors: lastValidationErrors,
        responseLength: fullText.length,
      });
      if (fullText.length > 0) {
        log.debug('RAP raw response (last 1500 chars)', { tail: fullText.slice(-1500) });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      log.error('RAP generatePlan exception', { attempt: attempt + 1, error: msg });
      emitError(msg);
      return null;
    }
    attempt++;
  }

  log.error('Could not get valid RAP plan after retries', {
    attempts: MAX_REPAIR_ATTEMPTS + 1,
    lastParseError,
    lastValidationErrors,
  });
  emitError('Could not get valid RAP plan after retries.');
  return null;
}

/**
 * Persist a plan's steps to the DB and emit plan:complete. Used for direct (no-LLM) plans e.g. slash-command skills.
 */
export function persistAndEmitPlan(plan: RAPMessage): void {
  const db = getDb();
  for (const step of plan.plan.steps) {
    db.prepare(
      `INSERT INTO actions (id, session_id, step_id, type, payload_json, status) VALUES (?, ?, ?, ?, ?, 'pending')`
    ).run(
      step.action.id,
      plan.session_id,
      step.step_id,
      step.action.type,
      JSON.stringify(step.action)
    );
  }
  emitComplete(plan);
}
