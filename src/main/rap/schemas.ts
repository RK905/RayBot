import Ajv, { type ValidateFunction } from 'ajv';
import type { RAPMessage, ActionEnvelope } from './types.js';

const ajv = new Ajv({ allErrors: true, strict: true });

const riskSchema = {
  type: 'object',
  properties: {
    level: { type: 'string', enum: ['low', 'medium', 'high'] },
    reasons: { type: 'array', items: { type: 'string' } },
  },
  required: ['level', 'reasons'],
  additionalProperties: false,
};

const previewSchema = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    effects: { type: 'array', items: { type: 'string' } },
    artifacts: { type: 'array' },
  },
  required: ['summary', 'effects', 'artifacts'],
  additionalProperties: false,
};

const actionEnvelopeSchema = {
  type: 'object',
  properties: {
    type: { type: 'string' },
    id: { type: 'string' },
    requires_approval: { type: 'boolean' },
    timeout_ms: { type: 'number' },
    risk: riskSchema,
    preview: previewSchema,
    payload: { type: 'object' },
  },
  required: ['type', 'id', 'requires_approval', 'timeout_ms', 'payload'],
  additionalProperties: false,
};

const planStepSchema = {
  type: 'object',
  properties: {
    step_id: { type: 'string' },
    title: { type: 'string' },
    rationale: { type: 'string' },
    action: actionEnvelopeSchema,
  },
  required: ['step_id', 'title', 'rationale', 'action'],
  additionalProperties: false,
};

const planSchema = {
  type: 'object',
  properties: {
    goal: { type: 'string' },
    steps: {
      type: 'array',
      items: planStepSchema,
      minItems: 1,
    },
  },
  required: ['goal', 'steps'],
  additionalProperties: false,
};

const rapMessageSchema = {
  type: 'object',
  properties: {
    protocol: { type: 'string', const: 'RAP' },
    version: { type: 'string' },
    session_id: { type: 'string' },
    proposed_by: { type: 'string' },
    plan: planSchema,
  },
  required: ['protocol', 'version', 'session_id', 'plan'],
  additionalProperties: false,
};

const validateRAP: ValidateFunction<RAPMessage> = ajv.compile(rapMessageSchema) as ValidateFunction<RAPMessage>;
const validateActionEnvelope: ValidateFunction<ActionEnvelope> = ajv.compile(actionEnvelopeSchema) as ValidateFunction<ActionEnvelope>;

export function validateRAPMessage(data: unknown): { valid: true; data: RAPMessage } | { valid: false; errors: string[] } {
  if (validateRAP(data)) {
    return { valid: true, data };
  }
  const errors = (validateRAP.errors ?? []).map((e) => `${e.instancePath} ${e.message}`).filter(Boolean);
  return { valid: false, errors };
}

export function validateAction(data: unknown): { valid: true; data: ActionEnvelope } | { valid: false; errors: string[] } {
  if (validateActionEnvelope(data)) {
    return { valid: true, data: data as ActionEnvelope };
  }
  const errors = (validateActionEnvelope.errors ?? []).map((e) => `${e.instancePath} ${e.message}`).filter(Boolean);
  return { valid: false, errors };
}

const KNOWN_ACTION_TYPES = new Set<string>([
  'fs.read_file',
  'fs.write_file',
  'fs.list_dir',
  'fs.search_text',
  'shell.run',
  'browser.open',
  'browser.navigate',
  'browser.click',
  'browser.type',
  'browser.extract',
  'github.create_issue',
  'github.create_pr',
  'telegram.send_message',
]);

export function isKnownActionType(type: string): boolean {
  return KNOWN_ACTION_TYPES.has(type);
}
