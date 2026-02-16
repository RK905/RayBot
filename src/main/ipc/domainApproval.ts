import type { IpcMainInvokeEvent } from 'electron';
import { handleDomainApprovalResponse } from '../domainApproval.js';

export async function handleDomainApprovalResponseIpc(
  _event: IpcMainInvokeEvent,
  requestId: string,
  approved: boolean
): Promise<{ ok: boolean }> {
  handleDomainApprovalResponse(requestId, approved);
  return { ok: true };
}
