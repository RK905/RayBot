/**
 * When a browser action needs to navigate to a domain not yet on the allowlist,
 * ask the user (renderer) to approve. Main process waits for response then adds domain or throws.
 */

import type { WebContents } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from './db/index.js';
import { log } from './logger.js';

let getWebContents: (() => WebContents | null) | null = null;

const pending = new Map<string, { domain: string; resolve: (approved: boolean) => void }>();

export function setDomainApprovalGetWebContents(fn: () => WebContents | null): void {
  getWebContents = fn;
}

/**
 * Ask the user to approve adding the domain to the allowlist. Returns true if approved (and adds domain), false if denied.
 * If there is no window to show the prompt, returns false.
 */
export function requestDomainApproval(domain: string): Promise<boolean> {
  const wc = getWebContents?.();
  if (!wc || wc.isDestroyed()) {
    log.warn('domain approval: no webContents, denying', { domain });
    return Promise.resolve(false);
  }
  const requestId = uuidv4();
  return new Promise<boolean>((resolve) => {
    pending.set(requestId, { domain, resolve });
    wc.send('domain:approvalRequested', { requestId, domain });
    // Timeout: if renderer never responds, deny after 2 minutes
    setTimeout(() => {
      if (pending.has(requestId)) {
        pending.delete(requestId);
        log.warn('domain approval: timeout', { domain, requestId });
        resolve(false);
      }
    }, 120_000);
  });
}

/**
 * Called from IPC when the user clicks Approve or Deny in the domain approval modal.
 */
export function handleDomainApprovalResponse(requestId: string, approved: boolean): void {
  const entry = pending.get(requestId);
  if (!entry) {
    log.warn('domain approval: unknown requestId', { requestId });
    return;
  }
  pending.delete(requestId);
  if (approved && entry.domain) {
    try {
      const db = getDb();
      db.prepare('INSERT OR IGNORE INTO domains (domain, approved) VALUES (?, 1)').run(entry.domain);
      log.info('domain approval: domain added', { domain: entry.domain });
    } catch (e) {
      log.error('domain approval: failed to add domain', { domain: entry.domain, error: e });
    }
  }
  entry.resolve(approved);
}
