import type { IpcMainInvokeEvent } from 'electron';
import { setPlanSender, generatePlan } from '../planner/index.js';

export async function handleChatSend(
  event: IpcMainInvokeEvent,
  sessionId: string,
  message: string
): Promise<{ ok: boolean; error?: string }> {
  setPlanSender(event.sender);
  try {
    await generatePlan(sessionId, message);
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
}
