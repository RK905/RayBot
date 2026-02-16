import type { IpcMainInvokeEvent } from 'electron';
import { getTelegramStatus } from '../telegramPoll.js';

export async function handleTelegramStatus(
  _event: IpcMainInvokeEvent
): Promise<{ hasToken: boolean; status: string; message?: string }> {
  return getTelegramStatus();
}
