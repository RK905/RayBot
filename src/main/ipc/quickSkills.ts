import type { IpcMainInvokeEvent } from 'electron';
import { getDb } from '../db/index.js';

export type QuickSkillRow = {
  command: string;
  url: string;
  domain: string;
  goal: string;
  selector: string;
};

export async function handleQuickSkillsList(_event: IpcMainInvokeEvent): Promise<QuickSkillRow[]> {
  const db = getDb();
  const rows = db.prepare('SELECT command, url, domain, goal, selector FROM quick_skills ORDER BY command').all() as QuickSkillRow[];
  return rows;
}

export async function handleQuickSkillAdd(
  _event: IpcMainInvokeEvent,
  skill: { command: string; url: string; domain: string; goal: string; selector?: string }
): Promise<{ ok: boolean } | { error: string }> {
  const command = (skill.command ?? '').trim().toLowerCase().replace(/^\//, '');
  if (!command) return { error: 'Command is required (e.g. fllotto)' };
  const url = (skill.url ?? '').trim();
  if (!url) return { error: 'URL is required' };
  const domain = (skill.domain ?? '').trim();
  if (!domain) return { error: 'Domain is required (e.g. example.com)' };
  const goal = (skill.goal ?? '').trim() || url;
  const selector = (skill.selector ?? 'body').trim() || 'body';

  const db = getDb();
  try {
    db.prepare(
      'INSERT INTO quick_skills (command, url, domain, goal, selector) VALUES (?, ?, ?, ?, ?)'
    ).run(command, url, domain, goal, selector);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('UNIQUE')) return { error: `Command /${command} already exists` };
    return { error: msg };
  }
}

export async function handleQuickSkillUpdate(
  _event: IpcMainInvokeEvent,
  oldCommand: string,
  skill: { command?: string; url?: string; domain?: string; goal?: string; selector?: string }
): Promise<{ ok: boolean } | { error: string }> {
  const prev = (oldCommand ?? '').trim().toLowerCase().replace(/^\//, '');
  if (!prev) return { error: 'Command to update is required' };

  const db = getDb();
  const row = db.prepare('SELECT command, url, domain, goal, selector FROM quick_skills WHERE command = ?').get(prev) as QuickSkillRow | undefined;
  if (!row) return { error: `Quick skill /${prev} not found` };

  const command = (skill.command ?? row.command).trim().toLowerCase().replace(/^\//, '') || row.command;
  const url = (skill.url ?? row.url).trim() || row.url;
  const domain = (skill.domain ?? row.domain).trim() || row.domain;
  const goal = (skill.goal ?? row.goal).trim() || row.goal;
  const selector = (skill.selector ?? row.selector).trim() || 'body';

  try {
    if (command !== prev) {
      db.prepare('DELETE FROM quick_skills WHERE command = ?').run(prev);
    }
    db.prepare(
      'INSERT OR REPLACE INTO quick_skills (command, url, domain, goal, selector) VALUES (?, ?, ?, ?, ?)'
    ).run(command, url, domain, goal, selector);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { error: msg };
  }
}

export async function handleQuickSkillDelete(
  _event: IpcMainInvokeEvent,
  command: string
): Promise<{ ok: boolean } | { error: string }> {
  const cmd = (command ?? '').trim().toLowerCase().replace(/^\//, '');
  if (!cmd) return { error: 'Command is required' };
  const db = getDb();
  const r = db.prepare('DELETE FROM quick_skills WHERE command = ?').run(cmd);
  return r.changes > 0 ? { ok: true } : { error: `Quick skill /${cmd} not found` };
}
