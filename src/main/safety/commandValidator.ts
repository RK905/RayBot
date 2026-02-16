/**
 * Shell command validator: allowlist + arg regex. No pipes, redirection, sudo, bash -c.
 */

import { getDb } from '../db/index.js';

const DANGEROUS_PATTERN = new RegExp(
  '[|<>$;&`\\n]|&&|\\|\\||\\$\\(|sudo|bash\\s+-c|sh\\s+-c',
  'i'
);

export function isCommandAllowed(command: string): boolean {
  if (DANGEROUS_PATTERN.test(command)) return false;
  const db = getDb();
  const row = db.prepare('SELECT enabled FROM allowlist_commands WHERE command = ?').get(command) as { enabled: number } | undefined;
  return row?.enabled === 1;
}

export function validateShellArgs(command: string, args: string[]): boolean {
  const joined = args.join(' ');
  if (DANGEROUS_PATTERN.test(joined)) return false;
  const db = getDb();
  const row = db.prepare('SELECT arg_policy_json FROM allowlist_commands WHERE command = ? AND enabled = 1').get(command) as { arg_policy_json: string | null } | undefined;
  if (!row) return false;
  if (!row.arg_policy_json) return true; // no policy = allow any args (MVP: still block dangerous)
  try {
    const policy = JSON.parse(row.arg_policy_json) as { allowed?: { pattern: string }[]; blocked?: { pattern: string }[] };
    const full = `${command} ${joined}`;
    if (policy.blocked?.some((b) => new RegExp(b.pattern).test(full))) return false;
    if (policy.allowed?.length) {
      return policy.allowed.some((a) => new RegExp(a.pattern).test(full));
    }
  } catch {
    return false;
  }
  return true;
}
