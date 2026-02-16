/**
 * Execution pipeline: approve → validate → execute → log.
 * Phase 2 will wire fs/shell executors; here we stub and log.
 */

import { getDb } from '../db/index.js';
import { runStep } from './runner.js';
import { log } from '../logger.js';

const pendingApprovals = new Map<string, { resolve: () => void; reject: (err: Error) => void }>();
let cancelRequested = new Set<string>();

/** Mark a step as approved. No action runs until the user runs the plan. */
export function approveStep(sessionId: string, stepId: string): Promise<void> {
  const db = getDb();
  db.prepare(
    'UPDATE actions SET approved = 1 WHERE session_id = ? AND step_id = ? AND status = ?'
  ).run(sessionId, stepId, 'pending');
  return Promise.resolve();
}

/** Run all approved steps for a session in order. Call this after the user has approved every step. */
export async function runApprovedSteps(sessionId: string): Promise<void> {
  const db = getDb();
  const rows = db.prepare(
    `SELECT step_id FROM actions WHERE session_id = ? AND approved = 1 AND status = 'pending' ORDER BY created_at ASC`
  ).all(sessionId) as { step_id: string }[];
  log.info('runApprovedSteps', { sessionId, stepCount: rows.length, stepIds: rows.map((r) => r.step_id) });
  for (const row of rows) {
    log.debug('runApprovedSteps running step', { stepId: row.step_id });
    await runStep(sessionId, row.step_id);
  }
}

/** Approve all pending steps and run them (e.g. from Telegram Accept). */
export async function approveAllAndRun(sessionId: string): Promise<void> {
  const db = getDb();
  db.prepare('UPDATE actions SET approved = 1 WHERE session_id = ? AND status = ?').run(sessionId, 'pending');
  await runApprovedSteps(sessionId);
}

export function rejectStep(sessionId: string, stepId: string): void {
  const key = `${sessionId}:${stepId}`;
  const pending = pendingApprovals.get(key);
  if (pending) {
    pendingApprovals.delete(key);
    pending.reject(new Error('User rejected'));
  }
  const db = getDb();
  db.prepare('UPDATE actions SET status = ? WHERE session_id = ? AND step_id = ?').run('rejected', sessionId, stepId);
}

export function cancelExecution(sessionId: string): void {
  cancelRequested.add(sessionId);
}

export function isCancelRequested(sessionId: string): boolean {
  return cancelRequested.has(sessionId);
}

export function clearCancel(sessionId: string): void {
  cancelRequested.delete(sessionId);
}
