import type { ActionEnvelope } from '../rap/types.js';
import * as browserApi from '../browser/index.js';
import type { ExecutionResult } from './dispatcher.js';
import { log } from '../logger.js';

export async function executeBrowser(action: ActionEnvelope): Promise<ExecutionResult> {
  const payload = action.payload as Record<string, unknown>;
  const timeoutMs = action.timeout_ms ?? 60000;
  log.debug('browser action', { type: action.type, payload });

  const requireSelector = (): string => {
    const s = payload.selector;
    if (s == null || typeof s !== 'string' || !s.trim()) {
      log.error('browser action missing selector', { type: action.type, payload });
      throw new Error(`${action.type}: selector is required and must be a non-empty string (e.g. "button", "#id", "[data-testid=submit]")`);
    }
    return s.trim();
  };

  const run = async (): Promise<ExecutionResult> => {
    switch (action.type) {
      case 'browser.open': {
        const headless = (payload.headless as boolean) ?? false;
        const viewport = payload.viewport as { width: number; height: number } | undefined;
        await browserApi.openBrowser(headless, viewport);
        // Fallback: if the model put url/domain in open (instead of a separate navigate step), navigate now so the browser doesn't stay on about:blank
        const url = typeof payload.url === 'string' ? payload.url.trim() : '';
        const domainRaw = payload.domain;
        const domain =
          typeof domainRaw === 'string'
            ? domainRaw.trim()
            : domainRaw && typeof domainRaw === 'object' && 'domain' in domainRaw
              ? String((domainRaw as { domain: string }).domain).trim()
              : '';
        if (url && domain) {
          log.info('browser.open: payload had url/domain, navigating', { url, domain });
          await browserApi.navigate(url, domain);
        }
        return { data: { opened: true } };
      }
      case 'browser.navigate': {
        const url = typeof payload.url === 'string' ? payload.url.trim() : '';
        if (!url) {
          log.error('browser.navigate missing url', { payload, actionType: action.type });
          throw new Error('browser.navigate: payload.url is required (e.g. "https://example.com")');
        }
        const domainRaw = payload.domain;
        const domain =
          typeof domainRaw === 'string'
            ? domainRaw.trim()
            : domainRaw && typeof domainRaw === 'object' && 'domain' in domainRaw
              ? String((domainRaw as { domain: string }).domain).trim()
              : '';
        if (!domain) {
          log.error('browser.navigate missing domain', { payload, actionType: action.type });
          throw new Error('browser.navigate: payload.domain is required (e.g. { "domain": "example.com" } or "example.com"). Add the domain in Settings > Domains first.');
        }
        log.info('browser.navigate', { url, domain });
        await browserApi.navigate(url, domain);
        return { data: { url } };
      }
      case 'browser.click': {
        const selector = requireSelector();
        const frame = payload.frame as string | undefined;
        const waitFor = payload.wait_for as string | undefined;
        await browserApi.click(selector, frame, waitFor);
        return { data: { clicked: selector } };
      }
      case 'browser.type': {
        const selector = requireSelector();
        const text = payload.text as string;
        await browserApi.type(selector, text ?? '');
        return { data: { typed: true } };
      }
      case 'browser.extract': {
        const selector = requireSelector();
        const format = (payload.format as string) ?? 'text';
        const maxChars = payload.max_chars as number | undefined;
        const text = await browserApi.extract(selector, format, maxChars);
        return { data: { text } };
      }
      default:
        throw new Error(`Unknown browser action: ${action.type}`);
    }
  };

  return await withTimeout(run(), timeoutMs);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}
