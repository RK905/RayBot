import type { ActionEnvelope } from '../rap/types.js';
import { sendMessage } from '../integrations/telegram.js';
import type { ExecutionResult } from './dispatcher.js';

function getSecretId(payload: Record<string, unknown>): string {
  const auth = payload.auth as { secret_id: string; label: string } | undefined;
  if (!auth?.secret_id) throw new Error('Missing auth.secret_id');
  return auth.secret_id;
}

export async function executeTelegram(action: ActionEnvelope): Promise<ExecutionResult> {
  const payload = action.payload as Record<string, unknown>;
  const secretId = getSecretId(payload);
  const chatId = payload.chat_id as string;
  const text = payload.text as string;
  const parseMode = payload.parse_mode as string | undefined;
  const result = await sendMessage(secretId, chatId, text, parseMode);
  return { data: result };
}
