import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('raybot', {
  // Chat / planner
  sendMessage: (sessionId: string, message: string) =>
    ipcRenderer.invoke('chat:send', sessionId, message),
  onPlanChunk: (cb: (chunk: string) => void) => {
    ipcRenderer.on('plan:chunk', (_e, chunk: string) => cb(chunk));
  },
  onPlanComplete: (cb: (plan: unknown) => void) => {
    ipcRenderer.on('plan:complete', (_e, plan: unknown) => cb(plan));
  },
  onPlanError: (cb: (err: string) => void) => {
    ipcRenderer.on('plan:error', (_e, err: string) => cb(err));
  },

  // Sessions
  createSession: () => ipcRenderer.invoke('session:create'),
  listSessions: () => ipcRenderer.invoke('session:list'),
  getSession: (id: string) => ipcRenderer.invoke('session:get', id),
  setSessionTitle: (id: string, title: string) => ipcRenderer.invoke('session:setTitle', id, title),
  onTelegramSessionCreated: (cb: (sessionId: string) => void) => {
    ipcRenderer.on('telegram:sessionCreated', (_e, sessionId: string) => cb(sessionId));
  },
  onTelegramPlanAccepted: (cb: (sessionId: string) => void) => {
    ipcRenderer.on('telegram:planAccepted', (_e, sessionId: string) => cb(sessionId));
  },
  getTelegramStatus: () => ipcRenderer.invoke('telegram:status'),
  onTelegramStatus: (cb: (status: { hasToken: boolean; status: string; message?: string }) => void) => {
    ipcRenderer.on('telegram:statusChanged', (_e, status: { hasToken: boolean; status: string; message?: string }) => cb(status));
  },
  onDomainApprovalRequested: (cb: (payload: { requestId: string; domain: string }) => void) => {
    ipcRenderer.on('domain:approvalRequested', (_e, payload: { requestId: string; domain: string }) => cb(payload));
  },
  respondToDomainApproval: (requestId: string, approved: boolean) =>
    ipcRenderer.invoke('domain:approvalResponse', requestId, approved),

  // Approval / execution
  approveStep: (sessionId: string, stepId: string) =>
    ipcRenderer.invoke('execution:approve', sessionId, stepId),
  rejectStep: (sessionId: string, stepId: string) =>
    ipcRenderer.invoke('execution:reject', sessionId, stepId),
  cancelExecution: (sessionId: string) =>
    ipcRenderer.invoke('execution:cancel', sessionId),
  runApprovedSteps: (sessionId: string) =>
    ipcRenderer.invoke('execution:runApproved', sessionId),
  onStepResult: (cb: (result: unknown) => void) => {
    ipcRenderer.on('execution:stepResult', (_e, result: unknown) => cb(result));
  },

  // Ready state / first launch / onboarding
  getReadyState: () => ipcRenderer.invoke('app:readyState'),
  onReadyState: (cb: (state: unknown) => void) => {
    ipcRenderer.on('app:readyStateChanged', (_e, state: unknown) => cb(state));
  },
  recheckDependencies: () => ipcRenderer.invoke('app:recheck'),
  getOnboardingSteps: () => ipcRenderer.invoke('app:onboardingSteps'),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setFolderScopes: (scopes: { id: string; path: string }[]) =>
    ipcRenderer.invoke('settings:folderScopes', scopes),
  addFolderScope: (path: string) => ipcRenderer.invoke('settings:addFolderScope', path),
  getDomains: () => ipcRenderer.invoke('settings:domains:list'),
  addDomain: (domain: string) => ipcRenderer.invoke('settings:domains:add', domain),
  removeDomain: (domain: string) => ipcRenderer.invoke('settings:domains:remove', domain),
  getAllowlistCommands: () => ipcRenderer.invoke('settings:allowlist:list'),
  setAllowlistCommands: (commands: unknown[]) =>
    ipcRenderer.invoke('settings:allowlist:set', commands),
  setSecret: (id: string, label: string, value: string) =>
    ipcRenderer.invoke('settings:secret:set', id, label, value),
  setOllamaModel: (model: string) => ipcRenderer.invoke('settings:ollama:model', model),
  getOllamaModel: () => ipcRenderer.invoke('settings:ollama:getModel'),

  // Activity log
  getActions: (sessionId?: string) => ipcRenderer.invoke('activity:actions', sessionId),
  exportLog: (sessionId?: string) => ipcRenderer.invoke('activity:export', sessionId),

  // Dialogs (main process only)
  pickFolder: () => ipcRenderer.invoke('dialog:pickFolder'),

  // Quick skills
  getQuickSkills: () => ipcRenderer.invoke('quickSkills:list'),
  addQuickSkill: (skill: { command: string; url: string; domain: string; goal: string; selector?: string }) =>
    ipcRenderer.invoke('quickSkills:add', skill),
  updateQuickSkill: (oldCommand: string, skill: { command?: string; url?: string; domain?: string; goal?: string; selector?: string }) =>
    ipcRenderer.invoke('quickSkills:update', oldCommand, skill),
  deleteQuickSkill: (command: string) => ipcRenderer.invoke('quickSkills:delete', command),
});

export type RaybotApi = typeof contextBridge extends { exposeInMainWorld: (key: string, api: infer A) => void } ? A : never;
