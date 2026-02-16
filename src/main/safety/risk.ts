import type { ActionEnvelope } from '../rap/types.js';

export type RiskLevel = 'low' | 'medium' | 'high';

/**
 * Compute risk level for an action. Runtime overwrites LLM-suggested risk.
 */
export function computeRisk(action: ActionEnvelope): RiskLevel {
  switch (action.type) {
    case 'fs.read_file':
    case 'fs.list_dir':
    case 'fs.search_text':
    case 'browser.extract':
      return 'low';
    case 'fs.write_file':
    case 'shell.run':
    case 'browser.click':
    case 'browser.type':
    case 'telegram.send_message':
      return 'medium';
    case 'browser.navigate':
    case 'github.create_issue':
    case 'github.create_pr':
      return 'high';
    default:
      return 'medium';
  }
}
