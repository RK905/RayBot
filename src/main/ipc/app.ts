import type { IpcMainInvokeEvent } from 'electron';
import { getReadyState, checkReadyState, getOnboardingSteps } from '../ollama/ready.js';

export async function handleAppReadyState(_event: IpcMainInvokeEvent): Promise<{
  status: 'checking' | 'ready' | 'installing_ollama' | 'pulling_model' | 'error';
  message?: string;
}> {
  return getReadyState();
}

/** Run full dependency check (install/pull as needed), emit progress to renderer, return final state */
export async function handleAppRecheck(event: IpcMainInvokeEvent): Promise<{
  status: string;
  message?: string;
}> {
  const onProgress = (state: { status: string; message?: string }) => {
    if (!event.sender.isDestroyed()) event.sender.send('app:readyStateChanged', state);
  };
  return checkReadyState(onProgress);
}

/** Get onboarding steps (quick check, no install). For initial onboarding UI */
export async function handleAppOnboardingSteps(_event: IpcMainInvokeEvent): Promise<{
  steps: { id: string; label: string; status: string; message?: string; instruction?: string; optional?: boolean }[];
  ready: boolean;
}> {
  return getOnboardingSteps();
}
