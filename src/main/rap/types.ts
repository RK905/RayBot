/**
 * RAP v1 — Structured Action Protocol types.
 * All actions are validated; LLM never executes raw text.
 */

export type RiskLevel = 'low' | 'medium' | 'high';

export interface PathRef {
  path: string;
  scope_id: string;
}

export interface RepoRef {
  root: PathRef;
}

export interface DomainRef {
  domain: string;
}

export interface SecretRef {
  secret_id: string;
  label: string;
}

export interface Risk {
  level: RiskLevel;
  reasons: string[];
}

export interface Preview {
  summary: string;
  effects: string[];
  artifacts: unknown[];
}

export interface ActionEnvelope {
  type: string;
  id: string;
  requires_approval: boolean;
  timeout_ms: number;
  risk?: Risk;
  preview?: Preview;
  payload: Record<string, unknown>;
}

// Filesystem
export interface FsReadFilePayload {
  file: PathRef;
  max_bytes?: number;
}

export interface FsWriteFilePayload {
  file: PathRef;
  mode: 'patch' | 'replace';
  patch?: { format: string; diff: string };
}

export interface FsListDirPayload {
  dir: PathRef;
  recursive?: boolean;
  max_entries?: number;
}

export interface FsSearchTextPayload {
  dir: PathRef;
  query: string;
  file_glob?: string;
  max_matches?: number;
}

// Shell
export interface ShellRunPayload {
  cwd: PathRef;
  command: string;
  args: string[];
  env?: Record<string, string>;
  stdin?: string | null;
  stream_output?: boolean;
}

// Browser
export interface BrowserOpenPayload {
  profile: 'persistent';
  headless: boolean;
  viewport?: { width: number; height: number };
}

export interface BrowserNavigatePayload {
  url: string;
  domain: DomainRef;
}

export interface BrowserClickPayload {
  selector: string;
  frame?: string;
  wait_for?: string;
}

export interface BrowserTypePayload {
  selector: string;
  text: string;
  mask_in_logs?: boolean;
}

export interface BrowserExtractPayload {
  selector: string;
  format: string;
  max_chars?: number;
}

// GitHub
export interface GitHubCreateIssuePayload {
  auth: SecretRef;
  repo: string;
  title: string;
  body: string;
  labels?: string[];
}

export interface GitHubCreatePrPayload {
  auth: SecretRef;
  repo: string;
  head: string;
  base: string;
  title: string;
  body: string;
}

// Telegram
export interface TelegramSendMessagePayload {
  auth: SecretRef;
  chat_id: string;
  text: string;
  parse_mode?: string;
}

export interface PlanStep {
  step_id: string;
  title: string;
  rationale: string;
  action: ActionEnvelope;
}

export interface RAPPlan {
  goal: string;
  steps: PlanStep[];
}

export interface RAPMessage {
  protocol: 'RAP';
  version: string;
  session_id: string;
  proposed_by?: string;
  plan: RAPPlan;
}

export type RAPActionType =
  | 'fs.read_file'
  | 'fs.write_file'
  | 'fs.list_dir'
  | 'fs.search_text'
  | 'shell.run'
  | 'browser.open'
  | 'browser.navigate'
  | 'browser.click'
  | 'browser.type'
  | 'browser.extract'
  | 'github.create_issue'
  | 'github.create_pr'
  | 'telegram.send_message';
