/**
 * File-based debug logger. Writes to ~/.raybot/logs/raybot.log for debugging.
 */

import fs from 'fs';
import path from 'path';
import { getRaybotHome } from './db/index.js';

const LOG_DIR = path.join(getRaybotHome(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'raybot.log');

function ensureLogDir(): void {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

function line(level: string, message: string, data?: unknown): string {
  const ts = new Date().toISOString();
  const dataStr = data !== undefined ? ` ${JSON.stringify(data)}` : '';
  return `${ts} [${level}] ${message}${dataStr}\n`;
}

function write(level: string, message: string, data?: unknown): void {
  try {
    ensureLogDir();
    fs.appendFileSync(LOG_FILE, line(level, message, data), { encoding: 'utf8' });
  } catch (err) {
    console.error('[raybot logger]', err);
  }
}

export const log = {
  debug: (message: string, data?: unknown) => write('DEBUG', message, data),
  info: (message: string, data?: unknown) => write('INFO', message, data),
  warn: (message: string, data?: unknown) => write('WARN', message, data),
  error: (message: string, data?: unknown) => write('ERROR', message, data),
};
