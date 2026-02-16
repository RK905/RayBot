/**
 * Telegram Bot API: send message and get updates (long polling). Uses SecretRef for bot token.
 */

import { getSecret } from './secrets.js';

const TELEGRAM_BOT_API = 'https://api.telegram.org/bot';

export interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { chat: { id: number }; message_id: number };
  };
}

export interface GetUpdatesResult {
  ok: boolean;
  result?: TelegramUpdate[];
}

export async function getUpdates(
  token: string,
  offset?: number,
  timeoutSeconds = 30
): Promise<GetUpdatesResult> {
  const params = new URLSearchParams();
  if (offset != null) params.set('offset', String(offset));
  params.set('timeout', String(timeoutSeconds));
  params.set('allowed_updates', JSON.stringify(['message', 'callback_query']));
  const url = `${TELEGRAM_BOT_API}${token}/getUpdates?${params.toString()}`;
  const res = await fetch(url);
  const data = (await res.json()) as GetUpdatesResult;
  return data;
}

export async function sendMessage(
  secretId: string,
  chatId: string,
  text: string,
  parseMode?: string
): Promise<{ ok: boolean }> {
  const token = await getSecret(secretId);
  if (!token) throw new Error('Telegram bot token not found');
  const url = `${TELEGRAM_BOT_API}${token}/sendMessage`;
  const body: Record<string, unknown> = { chat_id: chatId, text };
  if (parseMode) body.parse_mode = parseMode;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean };
  if (!data.ok) throw new Error('Telegram API error');
  return { ok: true };
}

/** Inline button: { text, callback_data } */
export async function sendMessageWithKeyboard(
  secretId: string,
  chatId: string,
  text: string,
  buttons: { text: string; callback_data: string }[]
): Promise<{ ok: boolean }> {
  const token = await getSecret(secretId);
  if (!token) throw new Error('Telegram bot token not found');
  const url = `${TELEGRAM_BOT_API}${token}/sendMessage`;
  const body = {
    chat_id: chatId,
    text,
    reply_markup: { inline_keyboard: [buttons] },
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean };
  if (!data.ok) throw new Error('Telegram API error');
  return { ok: true };
}

export async function answerCallbackQuery(
  token: string,
  callbackQueryId: string,
  text?: string
): Promise<{ ok: boolean }> {
  const url = `${TELEGRAM_BOT_API}${token}/answerCallbackQuery`;
  const body: Record<string, unknown> = { callback_query_id: callbackQueryId };
  if (text) body.text = text;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean };
  if (!data.ok) throw new Error('Telegram API error');
  return { ok: true };
}
