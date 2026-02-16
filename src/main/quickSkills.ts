/**
 * Slash-command quick skills. Direct skills (url + domain) skip the LLM and use a fixed navigate + extract plan.
 * Built-in skills are in DIRECT_SKILLS; user-created skills are in DB (quick_skills). getDirectSkill checks DB then built-in.
 */

import { v4 as uuidv4 } from 'uuid';
import { getDb } from './db/index.js';
import type { RAPMessage } from './rap/types.js';

export interface DirectSkill {
  url: string;
  domain: string;
  goal: string;
  selector?: string;
}

/** Built-in direct skills (no LLM). User-created ones are in quick_skills table. */
export const DIRECT_SKILLS: Record<string, DirectSkill> = {
  fllotto: {
    url: 'https://www.flalottery.com',
    domain: 'flalottery.com',
    goal: 'Get Florida Lottery today\'s results',
    selector: 'body',
  },
  nylotto: {
    url: 'https://nylottery.ny.gov',
    domain: 'nylottery.ny.gov',
    goal: 'Get NY Lottery today\'s results',
    selector: 'body',
  },
};

/** Legacy: prompt-only skills (still use LLM). Use for custom flows. */
export const PROMPT_SKILLS: Record<string, string> = {};

/**
 * If message is a slash command, return the command name (lowercase, no slash). Otherwise null.
 */
export function getSlashCommandName(message: string): string | null {
  const t = message.trim();
  if (!t.startsWith('/')) return null;
  return t.slice(1).split(/\s/)[0].toLowerCase();
}

function getDirectSkillFromDb(commandName: string): DirectSkill | null {
  const db = getDb();
  const row = db.prepare('SELECT command, url, domain, goal, selector FROM quick_skills WHERE command = ?').get(commandName) as
    | { url: string; domain: string; goal: string; selector: string }
    | undefined;
  if (!row) return null;
  return {
    url: row.url,
    domain: row.domain,
    goal: row.goal,
    selector: row.selector || 'body',
  };
}

export function getDirectSkill(commandName: string): DirectSkill | null {
  return getDirectSkillFromDb(commandName) ?? DIRECT_SKILLS[commandName] ?? null;
}

export function getPromptSkill(commandName: string): string | null {
  return PROMPT_SKILLS[commandName] ?? null;
}

/**
 * Build a minimal RAP (navigate + extract) for a direct skill. No LLM. Call persistAndEmitPlan(plan) after.
 */
export function buildDirectPlan(sessionId: string, skill: DirectSkill): RAPMessage {
  const navId = uuidv4();
  const navStepId = uuidv4();
  const extId = uuidv4();
  const extStepId = uuidv4();
  const selector = skill.selector ?? 'body';

  return {
    protocol: 'RAP',
    version: '1.0',
    session_id: sessionId,
    proposed_by: 'quick_skill',
    plan: {
      goal: skill.goal,
      steps: [
        {
          step_id: navStepId,
          title: `Open ${skill.domain}`,
          rationale: 'Navigate to the site.',
          action: {
            type: 'browser.navigate',
            id: navId,
            requires_approval: true,
            timeout_ms: 60000,
            risk: { level: 'low', reasons: [] },
            preview: { summary: `Open ${skill.url}`, effects: [], artifacts: [] },
            payload: {
              url: skill.url,
              domain: { domain: skill.domain },
            },
          },
        },
        {
          step_id: extStepId,
          title: 'Extract page content',
          rationale: 'Get the results as text.',
          action: {
            type: 'browser.extract',
            id: extId,
            requires_approval: true,
            timeout_ms: 15000,
            risk: { level: 'low', reasons: [] },
            preview: { summary: `Extract ${selector}`, effects: [], artifacts: [] },
            payload: {
              selector,
              format: 'text',
              max_chars: 20000,
            },
          },
        },
      ],
    },
  };
}

export function listQuickSkills(): { command: string; description: string }[] {
  const fromDb = getDb()
    .prepare('SELECT command, goal FROM quick_skills ORDER BY command')
    .all() as { command: string; goal: string }[];
  const dbEntries = fromDb.map((r) => ({ command: `/${r.command}`, description: r.goal }));
  const builtIn = Object.entries(DIRECT_SKILLS).map(([cmd, s]) => ({
    command: `/${cmd}`,
    description: s.goal,
  }));
  const byCmd = new Map<string, string>();
  for (const e of [...builtIn, ...dbEntries]) {
    if (!byCmd.has(e.command)) byCmd.set(e.command, e.description);
  }
  const prompt = Object.entries(PROMPT_SKILLS).map(([cmd, p]) => ({
    command: `/${cmd}`,
    description: p.slice(0, 60) + (p.length > 60 ? '…' : ''),
  }));
  return [...Array.from(byCmd.entries(), ([command, description]) => ({ command, description })), ...prompt];
}
