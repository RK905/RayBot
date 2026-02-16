import type Database from 'better-sqlite3';

export function runMigrations(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS actions (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      step_id TEXT NOT NULL,
      type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      result_json TEXT,
      started_at TEXT,
      ended_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES sessions(id)
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      config_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS domains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain TEXT NOT NULL UNIQUE,
      approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS secrets (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      value_encrypted TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS allowlist_commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      command TEXT NOT NULL UNIQUE,
      enabled INTEGER NOT NULL DEFAULT 1,
      arg_policy_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS folder_scopes (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_text TEXT
    );

    CREATE TABLE IF NOT EXISTS quick_skills (
      command TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      domain TEXT NOT NULL,
      goal TEXT NOT NULL,
      selector TEXT DEFAULT 'body',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_actions_session ON actions(session_id);
    CREATE INDEX IF NOT EXISTS idx_actions_created ON actions(created_at);
  `);

  // Optional: add approved column if missing (two-phase: approve all, then run)
  try {
    const info = database.prepare("PRAGMA table_info(actions)").all() as { name: string }[];
    if (!info.some((c) => c.name === 'approved')) {
      database.exec('ALTER TABLE actions ADD COLUMN approved INTEGER NOT NULL DEFAULT 0');
    }
  } catch {
    // ignore
  }

  // Seed default allowlist commands (MVP)
  const defaultCommands = ['git', 'node', 'npm', 'yarn', 'pnpm', 'python', 'pip', 'ls', 'cat', 'grep'];
  const insert = database.prepare(`
    INSERT OR IGNORE INTO allowlist_commands (command, enabled) VALUES (?, 1)
  `);
  for (const cmd of defaultCommands) {
    insert.run(cmd);
  }
}
