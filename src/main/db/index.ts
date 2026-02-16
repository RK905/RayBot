import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { runMigrations } from './migrations.js';

const RAYBOT_HOME = path.join(process.env.HOME ?? process.env.USERPROFILE ?? '', '.raybot');

export function getRaybotHome(): string {
  return RAYBOT_HOME;
}

export function getDbPath(): string {
  return path.join(RAYBOT_HOME, 'raybot.db');
}

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export async function initDb(): Promise<void> {
  fs.mkdirSync(RAYBOT_HOME, { recursive: true });
  const dbPath = getDbPath();
  db = new Database(dbPath);
  runMigrations(db);
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
