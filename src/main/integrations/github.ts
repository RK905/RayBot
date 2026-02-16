/**
 * GitHub API: create issue, create PR. Uses SecretRef for token.
 */

import { getSecret } from './secrets.js';

const GITHUB_API = 'https://api.github.com';

async function getAuth(secretId: string): Promise<string> {
  const token = await getSecret(secretId);
  if (!token) throw new Error('GitHub token not found');
  return token;
}

export async function createIssue(
  secretId: string,
  repo: string,
  title: string,
  body: string,
  labels?: string[]
): Promise<{ url: string }> {
  const token = await getAuth(secretId);
  const res = await fetch(`${GITHUB_API}/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, body, labels: labels ?? [] }),
  });
  if (!res.ok) throw new Error(`GitHub API: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { html_url: string };
  return { url: data.html_url };
}

export async function createPr(
  secretId: string,
  repo: string,
  head: string,
  base: string,
  title: string,
  body: string
): Promise<{ url: string }> {
  const token = await getAuth(secretId);
  const res = await fetch(`${GITHUB_API}/repos/${repo}/pulls`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ head, base, title, body }),
  });
  if (!res.ok) throw new Error(`GitHub API: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { html_url: string };
  return { url: data.html_url };
}
