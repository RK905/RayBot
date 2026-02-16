import type { IpcMainInvokeEvent } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';

/** Create a session with a given title (used by IPC and Telegram poller). */
export function createSessionWithTitle(title: string): { id: string } {
  const id = uuidv4();
  const db = getDb();
  db.prepare('INSERT INTO sessions (id, title) VALUES (?, ?)').run(id, title);
  return { id };
}

export async function handleSessionCreate(_event: IpcMainInvokeEvent): Promise<{ id: string }> {
  return createSessionWithTitle('New chat');
}

export async function handleSessionList(_event: IpcMainInvokeEvent): Promise<{ id: string; title: string; created_at: string }[]> {
  const db = getDb();
  const rows = db.prepare('SELECT id, title, created_at FROM sessions ORDER BY created_at DESC').all() as { id: string; title: string; created_at: string }[];
  return rows;
}

export async function handleSessionGet(
  _event: IpcMainInvokeEvent,
  id: string
): Promise<{ id: string; title: string; created_at: string } | null> {
  const db = getDb();
  const row = db.prepare('SELECT id, title, created_at FROM sessions WHERE id = ?').get(id) as { id: string; title: string; created_at: string } | undefined;
  return row ?? null;
}

export async function handleSessionSetTitle(
  _event: IpcMainInvokeEvent,
  id: string,
  title: string
): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare('UPDATE sessions SET title = ? WHERE id = ?').run(title.trim() || 'New chat', id);
  return { ok: true };
}
