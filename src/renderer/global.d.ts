export interface RaybotApi {
  sendMessage: (sessionId: string, message: string) => Promise<{ ok: boolean; error?: string }>;
  onPlanChunk: (cb: (chunk: string) => void) => void;
  onPlanComplete: (cb: (plan: unknown) => void) => void;
  onPlanError: (cb: (err: string) => void) => void;
  createSession: () => Promise<{ id: string }>;
  listSessions: () => Promise<{ id: string; title: string; created_at: string }[]>;
  getSession: (id: string) => Promise<{ id: string; title: string; created_at: string } | null>;
  setSessionTitle: (id: string, title: string) => Promise<{ ok: boolean }>;
  onTelegramSessionCreated: (cb: (sessionId: string) => void) => void;
  onTelegramPlanAccepted: (cb: (sessionId: string) => void) => void;
  getTelegramStatus: () => Promise<{ hasToken: boolean; status: string; message?: string }>;
  onTelegramStatus: (cb: (status: { hasToken: boolean; status: string; message?: string }) => void) => void;
  onDomainApprovalRequested: (cb: (payload: { requestId: string; domain: string }) => void) => void;
  respondToDomainApproval: (requestId: string, approved: boolean) => Promise<{ ok: boolean }>;
  approveStep: (sessionId: string, stepId: string) => Promise<{ ok: boolean; error?: string }>;
  rejectStep: (sessionId: string, stepId: string) => Promise<{ ok: boolean }>;
  cancelExecution: (sessionId: string) => Promise<{ ok: boolean }>;
  runApprovedSteps: (sessionId: string) => Promise<{ ok: boolean; error?: string }>;
  onStepResult: (cb: (result: unknown) => void) => void;
  getReadyState: () => Promise<{ status: string; message?: string }>;
  onReadyState: (cb: (state: unknown) => void) => void;
  recheckDependencies: () => Promise<{ status: string; message?: string }>;
  getOnboardingSteps: () => Promise<{ steps: { id: string; label: string; status: string; message?: string; instruction?: string; optional?: boolean }[]; ready: boolean }>;
  getSettings: () => Promise<unknown>;
  setFolderScopes: (scopes: { id: string; path: string }[]) => Promise<{ ok: boolean }>;
  addFolderScope: (path: string) => Promise<{ id: string } | { error: string }>;
  getDomains: () => Promise<string[]>;
  addDomain: (domain: string) => Promise<{ ok: boolean }>;
  removeDomain: (domain: string) => Promise<{ ok: boolean }>;
  getAllowlistCommands: () => Promise<unknown[]>;
  setAllowlistCommands: (commands: unknown[]) => Promise<{ ok: boolean }>;
  setSecret: (id: string, label: string, value: string) => Promise<{ ok: boolean }>;
  setOllamaModel: (model: string) => Promise<{ ok: boolean }>;
  getOllamaModel: () => Promise<string>;
  getActions: (sessionId?: string) => Promise<unknown[]>;
  exportLog: (sessionId?: string) => Promise<string>;
  pickFolder: () => Promise<{ path: string } | { error: string }>;
  getQuickSkills: () => Promise<{ command: string; url: string; domain: string; goal: string; selector: string }[]>;
  addQuickSkill: (skill: { command: string; url: string; domain: string; goal: string; selector?: string }) => Promise<{ ok: boolean } | { error: string }>;
  updateQuickSkill: (oldCommand: string, skill: { command?: string; url?: string; domain?: string; goal?: string; selector?: string }) => Promise<{ ok: boolean } | { error: string }>;
  deleteQuickSkill: (command: string) => Promise<{ ok: boolean } | { error: string }>;
}

declare global {
  interface Window {
    raybot?: RaybotApi;
  }
}
