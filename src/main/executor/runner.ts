/**
 * Run a single step: load action, validate, execute (delegate to fs/shell/...), persist result.
 */

import { getDb } from '../db/index.js';
import { executeAction } from './dispatcher.js';
import { isKnownActionType } from '../rap/schemas.js';
import type { ActionEnvelope } from '../rap/types.js';
import { log } from '../logger.js';

export async function runStep(sessionId: string, stepId: string): Promise<void> {
  const db = getDb();
  const row = db.prepare(
    'SELECT id, type, payload_json FROM actions WHERE session_id = ? AND step_id = ? AND status = ?'
  ).get(sessionId, stepId, 'pending') as { id: string; type: string; payload_json: string } | undefined;

  if (!row) {
    log.debug('runStep: no pending action', { sessionId, stepId });
    return;
  }

  log.info('runStep start', { sessionId, stepId, type: row.type });
  const startedAt = new Date().toISOString();
  db.prepare('UPDATE actions SET status = ?, started_at = ? WHERE id = ?').run('running', startedAt, row.id);

  let result: { status: string; data?: unknown; error?: string; logs?: unknown[]; artifacts?: unknown[] };
  try {
    const action = JSON.parse(row.payload_json) as ActionEnvelope;
    if (!isKnownActionType(action.type)) {
      throw new Error(`Unknown action type: ${action.type}`);
    }
    if (!action.timeout_ms) action.timeout_ms = 60000;
    const out = await executeAction(action);
    result = { status: 'succeeded', data: out?.data, logs: out?.logs, artifacts: out?.artifacts };
    log.info('runStep succeeded', { sessionId, stepId, type: row.type });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    result = { status: 'failed', error: errMsg };
    log.error('runStep failed', { sessionId, stepId, type: row.type, error: errMsg });
  }

  const endedAt = new Date().toISOString();
  db.prepare(
    'UPDATE actions SET status = ?, result_json = ?, ended_at = ? WHERE id = ?'
  ).run(result.status, JSON.stringify(result), endedAt, row.id);
}
