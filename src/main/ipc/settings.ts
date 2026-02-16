import type { IpcMainInvokeEvent } from 'electron';
import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { setSecret as secretsSet } from '../integrations/secrets.js';

export async function handleSettingsGet(_event: IpcMainInvokeEvent): Promise<{
  folderScopes: { id: string; path: string }[];
  domains: string[];
  allowlistCommands: { command: string; enabled: boolean; arg_policy_json: string | null }[];
  ollamaModel: string;
}> {
  const db = getDb();
  const scopes = (db.prepare('SELECT id, path FROM folder_scopes').all() ?? []) as { id: string; path: string }[];
  const domains = (db.prepare('SELECT domain FROM domains WHERE approved = 1').all() ?? []) as { domain: string }[];
  const commands = (db.prepare('SELECT command, enabled, arg_policy_json FROM allowlist_commands').all() ?? []) as { command: string; enabled: number; arg_policy_json: string | null }[];
  const modelRow = db.prepare("SELECT value_text FROM app_settings WHERE key = 'ollama_model'").get() as { value_text: string } | undefined;
  return {
    folderScopes: scopes,
    domains: domains.map((d) => d.domain),
    allowlistCommands: commands.map((c) => ({ command: c.command, enabled: c.enabled === 1, arg_policy_json: c.arg_policy_json })),
    ollamaModel: modelRow?.value_text ?? 'llama3:8b-instruct-q4_K_M',
  };
}

export async function handleFolderScopes(
  _event: IpcMainInvokeEvent,
  scopes: { id: string; path: string }[]
): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare('DELETE FROM folder_scopes').run();
  const insert = db.prepare('INSERT INTO folder_scopes (id, path) VALUES (?, ?)');
  for (const s of scopes) {
    insert.run(s.id, s.path);
  }
  return { ok: true };
}

export async function handleAddFolderScope(_event: IpcMainInvokeEvent, path: string): Promise<{ id: string } | { error: string }> {
  const db = getDb();
  const id = uuidv4();
  try {
    db.prepare('INSERT INTO folder_scopes (id, path) VALUES (?, ?)').run(id, path);
    return { id };
  } catch {
    return { error: 'Failed to add scope' };
  }
}

export async function handleDomainsList(_event: IpcMainInvokeEvent): Promise<string[]> {
  const db = getDb();
  const rows = db.prepare('SELECT domain FROM domains WHERE approved = 1').all() as { domain: string }[];
  return rows.map((r) => r.domain);
}

export async function handleDomainsAdd(_event: IpcMainInvokeEvent, domain: string): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare('INSERT OR IGNORE INTO domains (domain, approved) VALUES (?, 1)').run(domain);
  return { ok: true };
}

export async function handleDomainsRemove(_event: IpcMainInvokeEvent, domain: string): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare('DELETE FROM domains WHERE domain = ?').run(domain);
  return { ok: true };
}

export async function handleAllowlistList(_event: IpcMainInvokeEvent): Promise<{ command: string; enabled: boolean; arg_policy_json: string | null }[]> {
  const db = getDb();
  const rows = db.prepare('SELECT command, enabled, arg_policy_json FROM allowlist_commands').all() as { command: string; enabled: number; arg_policy_json: string | null }[];
  return rows.map((r) => ({ command: r.command, enabled: r.enabled === 1, arg_policy_json: r.arg_policy_json }));
}

export async function handleAllowlistSet(
  _event: IpcMainInvokeEvent,
  commands: { command: string; enabled: boolean; arg_policy_json?: string | null }[]
): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare('DELETE FROM allowlist_commands').run();
  const insert = db.prepare('INSERT INTO allowlist_commands (command, enabled, arg_policy_json) VALUES (?, ?, ?)');
  for (const c of commands) {
    insert.run(c.command, c.enabled ? 1 : 0, c.arg_policy_json ?? null);
  }
  return { ok: true };
}

export async function handleSecretSet(
  _event: IpcMainInvokeEvent,
  id: string,
  label: string,
  value: string
): Promise<{ ok: boolean }> {
  await secretsSet(id, label, value);
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO secrets (id, label) VALUES (?, ?)').run(id, label);
  return { ok: true };
}

export async function handleOllamaModel(_event: IpcMainInvokeEvent, model: string): Promise<{ ok: boolean }> {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO app_settings (key, value_text) VALUES ('ollama_model', ?)").run(model);
  return { ok: true };
}

export async function handleOllamaGetModel(_event: IpcMainInvokeEvent): Promise<string> {
  const db = getDb();
  const row = db.prepare("SELECT value_text FROM app_settings WHERE key = 'ollama_model'").get() as { value_text: string } | undefined;
  return row?.value_text ?? 'llama3:8b-instruct-q4_K_M';
}
