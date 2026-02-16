/**
 * Dispatcher: route action by type to fs, shell, browser, or integrations.
 */

import type { ActionEnvelope } from '../rap/types.js';
import { executeFs } from './fs.js';
import { executeShell } from './shell.js';
import { executeBrowser } from './browser.js';
import { executeGitHub } from './github.js';
import { executeTelegram } from './telegram.js';

export interface ExecutionResult {
  data?: unknown;
  logs?: { level: string; message: string; ts: string }[];
  artifacts?: { type: string; ref: string; summary: string }[];
}

export async function executeAction(action: ActionEnvelope): Promise<ExecutionResult | undefined> {
  switch (action.type) {
    case 'fs.read_file':
    case 'fs.write_file':
    case 'fs.list_dir':
    case 'fs.search_text':
      return executeFs(action);
    case 'shell.run':
      return executeShell(action);
    case 'browser.open':
    case 'browser.navigate':
    case 'browser.click':
    case 'browser.type':
    case 'browser.extract':
      return executeBrowser(action);
    case 'github.create_issue':
    case 'github.create_pr':
      return executeGitHub(action);
    case 'telegram.send_message':
      return executeTelegram(action);
    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }
}
