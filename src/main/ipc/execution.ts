import type { IpcMainInvokeEvent } from 'electron';
import { approveStep as executorApprove, rejectStep as executorReject, cancelExecution as executorCancel, runApprovedSteps as executorRunApproved } from '../executor/pipeline.js';

export async function handleExecutionApprove(
  _event: IpcMainInvokeEvent,
  sessionId: string,
  stepId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await executorApprove(sessionId, stepId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function handleExecutionReject(
  _event: IpcMainInvokeEvent,
  sessionId: string,
  stepId: string
): Promise<{ ok: boolean }> {
  executorReject(sessionId, stepId);
  return { ok: true };
}

export async function handleExecutionCancel(
  _event: IpcMainInvokeEvent,
  sessionId: string
): Promise<{ ok: boolean }> {
  executorCancel(sessionId);
  return { ok: true };
}

export async function handleExecutionRunApproved(
  _event: IpcMainInvokeEvent,
  sessionId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await executorRunApproved(sessionId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
