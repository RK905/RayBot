/**
 * Playwright wrapper: controlled Chromium, persistent profile, domain allowlist.
 * Playwright is loaded lazily so the app starts even when playwright is not installed.
 */
/// <reference path="./playwright.d.ts" />
import path from 'path';
import { getRaybotHome } from '../db/index.js';
import { getDb } from '../db/index.js';
import { log } from '../logger.js';
import { requestDomainApproval } from '../domainApproval.js';

const PROFILE_PATH = path.join(getRaybotHome(), 'browser-profile');

type BrowserContext = import('playwright').BrowserContext;
type Page = import('playwright').Page;

let context: BrowserContext | null = null;
let page: Page | null = null;

function getChromium(): { launchPersistentContext: (path: string, options?: unknown) => Promise<BrowserContext> } {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('playwright').chromium;
  } catch {
    throw new Error(
      'Playwright is not installed or browsers are missing. From the project root run: npm install && npx playwright install chromium'
    );
  }
}

function isDomainApproved(domain: string): boolean {
  const db = getDb();
  const row = db.prepare('SELECT 1 FROM domains WHERE domain = ? AND approved = 1').get(domain) as { '1': number } | undefined;
  return row !== undefined;
}

export async function openBrowser(headless: boolean, viewport?: { width: number; height: number }): Promise<void> {
  if (context) {
    log.debug('browser openBrowser skipped (already open)');
    return;
  }
  log.info('browser openBrowser starting', { headless, viewport });
  const chromium = getChromium();
  const ctx = await chromium.launchPersistentContext(PROFILE_PATH, {
    headless,
    viewport: viewport ?? { width: 1280, height: 720 },
    channel: 'chromium',
  });
  context = ctx;
  const pages = ctx.pages();
  page = pages[0] ?? (await ctx.newPage());
  log.info('browser openBrowser done', { pageCount: ctx.pages().length });
}

export async function navigate(url: string, domain: string): Promise<void> {
  log.info('browser navigate called', { url, domain });
  if (!url?.trim()) throw new Error('browser.navigate: url is required');
  if (!domain?.trim()) throw new Error('browser.navigate: domain is required. Add it in Settings > Domains.');
  if (!isDomainApproved(domain)) {
    log.info('browser navigate requesting domain approval', { domain });
    const approved = await requestDomainApproval(domain);
    if (!approved) {
      log.warn('browser navigate domain denied by user', { domain });
      throw new Error(`Domain "${domain}" was not approved. Add it in Settings > Domains to allow.`);
    }
  }
  if (!context || !page) {
    log.info('browser navigate opening browser first');
    await openBrowser(false, { width: 1280, height: 720 });
  }
  if (!page) throw new Error('Browser not open');
  log.info('browser navigate page.goto starting', { url });
  try {
    await page.goto(url, { timeout: 60000, waitUntil: 'domcontentloaded' });
    log.info('browser navigate page.goto done', { url });
  } catch (err) {
    log.error('browser navigate page.goto failed', { url, error: err instanceof Error ? err.message : String(err) });
    throw err;
  }
}

export async function click(selector: string, _frame?: string, waitFor?: string): Promise<void> {
  if (!context || !page) {
    log.info('browser click opening browser first');
    await openBrowser(false, { width: 1280, height: 720 });
  }
  if (!page) throw new Error('Browser not open');
  if (selector == null || typeof selector !== 'string' || !selector.trim()) {
    throw new Error('browser.click: selector is required (e.g. "button", "#id")');
  }
  if (waitFor === 'networkidle') await page.waitForLoadState('networkidle');
  await page.click(selector, { timeout: 60000 });
}

export async function type(selector: string, text: string): Promise<void> {
  if (!context || !page) {
    log.info('browser type opening browser first');
    await openBrowser(false, { width: 1280, height: 720 });
  }
  if (!page) throw new Error('Browser not open');
  if (selector == null || typeof selector !== 'string' || !selector.trim()) {
    throw new Error('browser.type: selector is required (e.g. "input[name=email]")');
  }
  await page.fill(selector, text ?? '', { timeout: 60000 });
}

export async function extract(selector: string, format: string, maxChars?: number): Promise<string> {
  if (!context || !page) {
    log.info('browser extract opening browser first');
    await openBrowser(false, { width: 1280, height: 720 });
  }
  if (!page) throw new Error('Browser not open');
  if (selector == null || typeof selector !== 'string' || !selector.trim()) {
    throw new Error('browser.extract: selector is required (e.g. "body", ".content")');
  }
  const el = await page.$(selector);
  if (!el) throw new Error(`Selector not found: ${selector}`);
  const text = await el.textContent();
  const out = (text ?? '').slice(0, maxChars ?? 20000);
  return format === 'text' ? out : out;
}

export function closeBrowser(): void {
  if (context) context.close().catch(() => {});
  context = null;
  page = null;
}
