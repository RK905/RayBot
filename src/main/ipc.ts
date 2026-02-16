import { ipcMain } from 'electron';
import { handleChatSend } from './ipc/chat.js';
import { handleSessionCreate, handleSessionList, handleSessionGet, handleSessionSetTitle } from './ipc/session.js';
import { handleAppReadyState, handleAppRecheck, handleAppOnboardingSteps } from './ipc/app.js';
import { handleExecutionApprove, handleExecutionReject, handleExecutionCancel, handleExecutionRunApproved } from './ipc/execution.js';
import { handleSettingsGet, handleFolderScopes, handleAddFolderScope, handleDomainsList, handleDomainsAdd, handleDomainsRemove, handleAllowlistList, handleAllowlistSet, handleSecretSet, handleOllamaModel, handleOllamaGetModel } from './ipc/settings.js';
import { handleActivityActions, handleActivityExport } from './ipc/activity.js';
import { handleDialogPickFolder } from './ipc/dialog.js';
import { handleTelegramStatus } from './ipc/telegram.js';
import { handleDomainApprovalResponseIpc } from './ipc/domainApproval.js';
import {
  handleQuickSkillsList,
  handleQuickSkillAdd,
  handleQuickSkillUpdate,
  handleQuickSkillDelete,
} from './ipc/quickSkills.js';

export function registerIpcHandlers(): void {
  ipcMain.handle('chat:send', handleChatSend);
  ipcMain.on('plan:chunk', () => {});
  ipcMain.on('plan:complete', () => {});
  ipcMain.on('plan:error', () => {});

  ipcMain.handle('session:create', handleSessionCreate);
  ipcMain.handle('session:list', handleSessionList);
  ipcMain.handle('session:get', handleSessionGet);
  ipcMain.handle('session:setTitle', handleSessionSetTitle);

  ipcMain.handle('app:readyState', handleAppReadyState);
  ipcMain.handle('app:recheck', handleAppRecheck);
  ipcMain.handle('app:onboardingSteps', handleAppOnboardingSteps);

  ipcMain.handle('execution:approve', handleExecutionApprove);
  ipcMain.handle('execution:reject', handleExecutionReject);
  ipcMain.handle('execution:cancel', handleExecutionCancel);
  ipcMain.handle('execution:runApproved', handleExecutionRunApproved);

  ipcMain.handle('settings:get', handleSettingsGet);
  ipcMain.handle('settings:folderScopes', handleFolderScopes);
  ipcMain.handle('settings:addFolderScope', handleAddFolderScope);
  ipcMain.handle('settings:domains:list', handleDomainsList);
  ipcMain.handle('settings:domains:add', handleDomainsAdd);
  ipcMain.handle('settings:domains:remove', handleDomainsRemove);
  ipcMain.handle('settings:allowlist:list', handleAllowlistList);
  ipcMain.handle('settings:allowlist:set', handleAllowlistSet);
  ipcMain.handle('settings:secret:set', handleSecretSet);
  ipcMain.handle('settings:ollama:model', handleOllamaModel);
  ipcMain.handle('settings:ollama:getModel', handleOllamaGetModel);

  ipcMain.handle('activity:actions', handleActivityActions);
  ipcMain.handle('activity:export', handleActivityExport);

  ipcMain.handle('dialog:pickFolder', handleDialogPickFolder);

  ipcMain.handle('telegram:status', handleTelegramStatus);
  ipcMain.handle('domain:approvalResponse', handleDomainApprovalResponseIpc);

  ipcMain.handle('quickSkills:list', handleQuickSkillsList);
  ipcMain.handle('quickSkills:add', handleQuickSkillAdd);
  ipcMain.handle('quickSkills:update', handleQuickSkillUpdate);
  ipcMain.handle('quickSkills:delete', handleQuickSkillDelete);
}
