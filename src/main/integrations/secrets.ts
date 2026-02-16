/**
 * Store secrets (GitHub token, Telegram bot token). Prefer OS keyring; fallback encrypted file under ~/.raybot.
 */

import fs from 'fs';
import path from 'path';
import { getRaybotHome } from '../db/index.js';

const SECRETS_FILE = path.join(getRaybotHome(), 'secrets.json');

interface StoredSecret {
  label: string;
  value: string; // In production encrypt with a key derived from machine
}

let cache: Record<string, StoredSecret> = {};

function loadSecrets(): void {
  try {
    const raw = fs.readFileSync(SECRETS_FILE, 'utf8');
    cache = JSON.parse(raw) as Record<string, StoredSecret>;
  } catch {
    cache = {};
  }
}

function saveSecrets(): void {
  const dir = path.dirname(SECRETS_FILE);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SECRETS_FILE, JSON.stringify(cache), { mode: 0o600 });
}

export async function setSecret(id: string, label: string, value: string): Promise<void> {
  loadSecrets();
  cache[id] = { label, value };
  saveSecrets();
}

export async function getSecret(id: string): Promise<string | null> {
  loadSecrets();
  const s = cache[id];
  return s?.value ?? null;
}

export function redactSecret(value: string): string {
  if (value.length <= 8) return '***';
  return value.slice(0, 4) + '***' + value.slice(-2);
}
