/**
 * Long-poll Telegram for incoming messages; create a "Telegram" session and run the planner for each message.
 * Tracks status (hasToken, connection) for the Settings UI and skips old messages on startup.
 */

import type { WebContents } from 'electron';
import { getSecret } from './integrations/secrets.js';
import { getUpdates, sendMessageWithKeyboard, sendMessage, answerCallbackQuery } from './integrations/telegram.js';
import { createSessionWithTitle } from './ipc/session.js';
import { setPlanSender, generatePlan, persistAndEmitPlan } from './planner/index.js';
import { approveAllAndRun } from './executor/pipeline.js';
import {
  getSlashCommandName,
  getDirectSkill,
  getPromptSkill,
  buildDirectPlan,
  listQuickSkills,
  type DirectSkill,
} from './quickSkills.js';
import type { RAPMessage } from './rap/types.js';
import { log } from './logger.js';

const TELEGRAM_SECRET_ID = 'sec_telegram_bot_token';
const POLL_TIMEOUT_SECONDS = 30;
const NO_TOKEN_SLEEP_MS = 15_000;

export type TelegramStatus = {
  hasToken: boolean;
  status: 'disconnected' | 'polling' | 'error';
  message?: string;
};

let currentStatus: TelegramStatus = {
  hasToken: false,
  status: 'disconnected',
};

export function getTelegramStatus(): TelegramStatus {
  return { ...currentStatus };
}

function setStatus(updates: Partial<TelegramStatus>, getWebContents: () => WebContents | null): void {
  let changed = false;
  for (const [k, v] of Object.entries(updates)) {
    if (v !== (currentStatus as Record<string, unknown>)[k]) {
      changed = true;
      break;
    }
  }
  currentStatus = { ...currentStatus, ...updates };
  if (changed) {
    const wc = getWebContents();
    if (wc && !wc.isDestroyed()) wc.send('telegram:statusChanged', currentStatus);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Consume backlog of old updates (advance offset only) so we only process new messages. */
async function consumeBacklog(token: string): Promise<number | undefined> {
  let offset: number | undefined;
  for (;;) {
    const result = await getUpdates(token, offset, 0);
    if (!result.ok || !result.result?.length) return offset;
    for (const update of result.result) {
      offset = update.update_id + 1;
    }
  }
}

/**
 * Start the Telegram long-poll loop. Runs until app quits.
 * When a message is received, creates or reuses a "Telegram" session and runs the planner.
 */
export async function startTelegramPoll(
  getWebContents: () => WebContents | null
): Promise<void> {
  let offset: number | undefined;
  let telegramSessionId: string | null = null;
  let backlogConsumed = false;
  let hadToken = false;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const token = await getSecret(TELEGRAM_SECRET_ID);
    if (!token?.trim()) {
      hadToken = false;
      setStatus({ hasToken: false, status: 'disconnected', message: undefined }, getWebContents);
      await sleep(NO_TOKEN_SLEEP_MS);
      continue;
    }
    if (!hadToken) {
      hadToken = true;
      backlogConsumed = false;
    }

    setStatus({ hasToken: true, status: 'polling', message: undefined }, getWebContents);

    if (!backlogConsumed) {
      try {
        offset = await consumeBacklog(token);
        backlogConsumed = true;
      } catch (err) {
        console.error('[Telegram poll] consumeBacklog error:', err);
        setStatus({
          hasToken: true,
          status: 'error',
          message: err instanceof Error ? err.message : String(err),
        }, getWebContents);
        await sleep(5000);
        continue;
      }
    }

    try {
      const result = await getUpdates(token, offset, POLL_TIMEOUT_SECONDS);
      if (!result.ok) continue;
      const updates = result.result ?? [];
      if (updates.length === 0) continue;

      const webContents = getWebContents();
      if (webContents && !webContents.isDestroyed()) {
        setPlanSender(webContents);
      } else {
        setPlanSender(null);
      }

      for (const update of updates) {
        offset = update.update_id + 1;

        // Handle inline button reply (Accept / Deny plan)
        if (update.callback_query) {
          const cq = update.callback_query;
          const data = (cq.data ?? '').trim();
          const chatId = cq.message?.chat?.id;
          log.info('Telegram callback_query', { data: data.slice(0, 60), chatId });
          try {
            await answerCallbackQuery(token, cq.id);
            if (data.startsWith('accept:') && chatId != null) {
              const sessionId = data.slice(7).trim();
              if (!sessionId) {
                await sendMessage(TELEGRAM_SECRET_ID, String(chatId), 'Error: invalid session.');
                continue;
              }
              const wc = getWebContents();
              if (wc && !wc.isDestroyed()) wc.send('telegram:planAccepted', sessionId);
              await sendMessage(TELEGRAM_SECRET_ID, String(chatId), 'Running plan…');
              try {
                await approveAllAndRun(sessionId);
                await sendMessage(TELEGRAM_SECRET_ID, String(chatId), 'Plan finished.');
                if (wc && !wc.isDestroyed()) wc.send('telegram:planAccepted', sessionId);
              } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                log.error('Telegram approveAllAndRun failed', { sessionId, error: msg });
                await sendMessage(TELEGRAM_SECRET_ID, String(chatId), `Error: ${msg}`);
                const wcErr = getWebContents();
                if (wcErr && !wcErr.isDestroyed()) wcErr.send('telegram:planAccepted', sessionId);
              }
            } else if (data.startsWith('deny:') && chatId != null) {
              await sendMessage(TELEGRAM_SECRET_ID, String(chatId), 'Plan cancelled.');
            }
          } catch (err) {
            log.error('Telegram callback_query handling failed', { data, error: err });
            if (chatId != null) {
              await sendMessage(TELEGRAM_SECRET_ID, String(chatId), 'Something went wrong. Please try again.').catch(() => {});
            }
          }
          continue;
        }

        let text = update.message?.text?.trim();
        if (!text) continue;

        let directSkillForPlan: DirectSkill | null = null;
        if (text.startsWith('/')) {
          const cmd = getSlashCommandName(text);
          if (cmd === 'help') {
            const skills = listQuickSkills();
            const lines = ['Quick skills (slash commands):', ...skills.map((s) => `${s.command} — ${s.description}`), '', 'Or send any message for a custom plan.'];
            await sendMessage(TELEGRAM_SECRET_ID, String(update.message!.chat.id), lines.join('\n'));
            continue;
          }
          const directSkill = cmd ? getDirectSkill(cmd) : null;
          const promptSkill = cmd ? getPromptSkill(cmd) : null;
          if (directSkill) {
            log.info('Telegram direct skill (no LLM)', { command: `/${cmd}`, chatId: update.message?.chat?.id });
            directSkillForPlan = directSkill;
          } else if (promptSkill) {
            log.info('Telegram prompt skill', { command: `/${cmd}`, chatId: update.message?.chat?.id });
            text = promptSkill;
          } else if (cmd) {
            await sendMessage(
              TELEGRAM_SECRET_ID,
              String(update.message!.chat.id),
              'Unknown command. Send /help for a list of commands, or send a normal message.'
            );
            continue;
          }
        }

        log.info('Telegram message received', { text: text.slice(0, 200), chatId: update.message?.chat?.id });

        if (!telegramSessionId) {
          const { id } = createSessionWithTitle('Telegram');
          telegramSessionId = id;
          const wc = getWebContents();
          if (wc && !wc.isDestroyed()) wc.send('telegram:sessionCreated', id);
        }

        const chatId = update.message!.chat.id;
        try {
          let plan: RAPMessage | null = null;
          if (directSkillForPlan) {
            plan = buildDirectPlan(telegramSessionId, directSkillForPlan);
            persistAndEmitPlan(plan);
          } else {
            plan = await generatePlan(telegramSessionId, text);
          }
          if (plan) {
            const goal = plan.plan?.goal ?? 'Run plan';
            const steps = plan.plan?.steps ?? [];
            const summary = steps.length
              ? `${goal}\n\n${steps.map((s, i) => `${i + 1}. ${s.title ?? (s as { action?: { type?: string } }).action?.type ?? 'Step'}`).join('\n')}`
              : goal;
            const short = summary.length > 500 ? summary.slice(0, 497) + '…' : summary;
            await sendMessageWithKeyboard(
              TELEGRAM_SECRET_ID,
              String(chatId),
              `📋 Plan:\n${short}\n\nApprove to run?`,
              [
                { text: '✅ Accept', callback_data: `accept:${telegramSessionId}` },
                { text: '❌ Deny', callback_data: `deny:${telegramSessionId}` },
              ]
            );
          }
        } catch (err) {
          log.error('Telegram generatePlan error', { error: err });
          try {
            await sendMessage(TELEGRAM_SECRET_ID, String(chatId), `Error: ${err instanceof Error ? err.message : String(err)}`);
          } catch {
            // ignore
          }
        }
      }
    } catch (err) {
      console.error('[Telegram poll] getUpdates error:', err);
      setStatus({
        hasToken: true,
        status: 'error',
        message: err instanceof Error ? err.message : String(err),
      }, getWebContents);
      await sleep(5000);
    }
  }
}
