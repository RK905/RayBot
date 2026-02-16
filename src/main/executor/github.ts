import type { ActionEnvelope } from '../rap/types.js';
import * as githubApi from '../integrations/github.js';
import type { ExecutionResult } from './dispatcher.js';

function getSecretId(payload: Record<string, unknown>): string {
  const auth = payload.auth as { secret_id: string; label: string } | undefined;
  if (!auth?.secret_id) throw new Error('Missing auth.secret_id');
  return auth.secret_id;
}

export async function executeGitHub(action: ActionEnvelope): Promise<ExecutionResult> {
  const payload = action.payload as Record<string, unknown>;
  const secretId = getSecretId(payload);

  if (action.type === 'github.create_issue') {
    const repo = payload.repo as string;
    const title = payload.title as string;
    const body = payload.body as string;
    const labels = payload.labels as string[] | undefined;
    const result = await githubApi.createIssue(secretId, repo, title, body, labels);
    return { data: result };
  }

  if (action.type === 'github.create_pr') {
    const repo = payload.repo as string;
    const head = payload.head as string;
    const base = payload.base as string;
    const title = payload.title as string;
    const body = payload.body as string;
    const result = await githubApi.createPr(secretId, repo, head, base, title, body);
    return { data: result };
  }

  throw new Error(`Unknown GitHub action: ${action.type}`);
}
