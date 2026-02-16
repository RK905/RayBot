import type { IpcMainInvokeEvent } from 'electron';
import { getDb } from '../db/index.js';

export async function handleActivityActions(
  _event: IpcMainInvokeEvent,
  sessionId?: string
): Promise<{ id: string; session_id: string; step_id: string; type: string; status: string; result_json: string | null; started_at: string | null; ended_at: string | null; created_at: string }[]> {
  const db = getDb();
  let rows: { id: string; session_id: string; step_id: string; type: string; status: string; result_json: string | null; started_at: string | null; ended_at: string | null; created_at: string }[];
  if (sessionId) {
    rows = db.prepare('SELECT id, session_id, step_id, type, status, result_json, started_at, ended_at, created_at FROM actions WHERE session_id = ? ORDER BY created_at DESC').all(sessionId) as typeof rows;
  } else {
    rows = db.prepare('SELECT id, session_id, step_id, type, status, result_json, started_at, ended_at, created_at FROM actions ORDER BY created_at DESC LIMIT 500').all() as typeof rows;
  }
  return rows ?? [];
}

export async function handleActivityExport(
  _event: IpcMainInvokeEvent,
  sessionId?: string
): Promise<string> {
  const db = getDb();
  let rows: { id: string; session_id: string; step_id: string; type: string; payload_json: string; status: string; result_json: string | null; started_at: string | null; ended_at: string | null; created_at: string }[];
  if (sessionId) {
    rows = db.prepare('SELECT id, session_id, step_id, type, payload_json, status, result_json, started_at, ended_at, created_at FROM actions WHERE session_id = ? ORDER BY created_at').all(sessionId) as typeof rows;
  } else {
    rows = db.prepare('SELECT id, session_id, step_id, type, payload_json, status, result_json, started_at, ended_at, created_at FROM actions ORDER BY created_at').all() as typeof rows;
  }
  return JSON.stringify(rows, null, 2);
}
