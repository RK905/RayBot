import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { ollamaAvailable, listModels, pullModel } from './client.js';
import { getDb } from '../db/index.js';

const execFileAsync = promisify(execFile);

export type ReadyStatus =
  | 'checking'
  | 'ready'
  | 'installing_ollama'
  | 'pulling_model'
  | 'error';

export interface ReadyState {
  status: ReadyStatus;
  message?: string;
}

/** One dependency step for onboarding UI */
export interface OnboardingStep {
  id: string;
  label: string;
  status: 'ok' | 'missing' | 'checking' | 'installing' | 'error';
  message?: string;
  instruction?: string;
  optional?: boolean;
}

export interface OnboardingChecks {
  steps: OnboardingStep[];
  ready: boolean;
}

let cachedState: ReadyState = { status: 'checking' };

/**
 * Get default Ollama model from settings or default.
 */
function getDefaultModel(): string {
  try {
    const db = getDb();
    const row = db.prepare("SELECT value_text FROM app_settings WHERE key = 'ollama_model'").get() as { value_text: string } | undefined;
    return row?.value_text ?? 'llama3:8b-instruct-q4_K_M';
  } catch {
    return 'llama3:8b-instruct-q4_K_M';
  }
}

/**
 * Install Ollama on Linux (curl -fsSL https://ollama.com/install.sh | sh).
 * No terminal exposure: we run the installer script in the background.
 */
async function installOllama(): Promise<boolean> {
  if (process.platform !== 'linux') return false;
  try {
    const res = await fetch('https://ollama.com/install.sh', { signal: AbortSignal.timeout(15000) });
    const script = await res.text();
    const installPath = path.join(process.env.HOME ?? '', '.raybot', 'ollama-install.sh');
    fs.mkdirSync(path.dirname(installPath), { recursive: true });
    fs.writeFileSync(installPath, script, { mode: 0o700 });
    await execFileAsync('sh', [installPath], { timeout: 120_000, maxBuffer: 10 * 1024 * 1024 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Compute and cache ready state. Call on app start and when UI asks.
 * Optional onProgress is called whenever state changes (for onboarding UI).
 */
export async function checkReadyState(onProgress?: (state: ReadyState) => void): Promise<ReadyState> {
  const emit = (s: ReadyState) => {
    cachedState = s;
    onProgress?.(s);
  };
  try {
    const available = await ollamaAvailable();
    if (!available) {
      emit({ status: 'installing_ollama', message: 'Installing Ollama…' });
      const installed = await installOllama();
      if (!installed) {
        emit({ status: 'error', message: 'Could not install Ollama. Install it manually from https://ollama.com' });
        return cachedState;
      }
      // Wait a bit for Ollama to start
      await new Promise((r) => setTimeout(r, 3000));
      const now = await ollamaAvailable();
      if (!now) {
        emit({ status: 'error', message: 'Ollama installed but not running. Start it with: ollama serve' });
        return cachedState;
      }
    }

    const model = getDefaultModel();
    const models = await listModels();
    const hasModel = models.some((m) => m.name === model || m.name.startsWith(model.split(':')[0]));
    if (!hasModel) {
      emit({ status: 'pulling_model', message: `Downloading model ${model}…` });
      await pullModel(model);
    }

    emit({ status: 'ready', message: 'Ready' });
  } catch (err) {
    emit({
      status: 'error',
      message: err instanceof Error ? err.message : String(err),
    });
  }
  return cachedState;
}

/**
 * Quick check of each dependency (no install/pull). For onboarding UI.
 */
export async function getOnboardingSteps(): Promise<OnboardingChecks> {
  const steps: OnboardingStep[] = [];
  const model = getDefaultModel();

  // Ollama
  try {
    const available = await ollamaAvailable();
    if (available) {
      steps.push({ id: 'ollama', label: 'Ollama', status: 'ok', message: 'Running' });
    } else {
      steps.push({
        id: 'ollama',
        label: 'Ollama',
        status: 'missing',
        message: 'Not detected',
        instruction: process.platform === 'linux'
          ? 'Click "Recheck" to install automatically, or install from https://ollama.com'
          : 'Install from https://ollama.com then run "ollama serve" or restart RAYBot.',
      });
    }
  } catch {
    steps.push({
      id: 'ollama',
      label: 'Ollama',
      status: 'error',
      message: 'Check failed',
      instruction: 'Install from https://ollama.com',
    });
  }

  // Model
  try {
    const available = await ollamaAvailable();
    if (!available) {
      steps.push({
        id: 'model',
        label: `Model ${model}`,
        status: 'missing',
        message: 'Ollama not running',
        instruction: 'Start Ollama first, then click Recheck.',
      });
    } else {
      const models = await listModels();
      const hasModel = models.some((m) => m.name === model || m.name.startsWith(model.split(':')[0]));
      if (hasModel) {
        steps.push({ id: 'model', label: `Model ${model}`, status: 'ok', message: 'Downloaded' });
      } else {
        steps.push({
          id: 'model',
          label: `Model ${model}`,
          status: 'missing',
          message: 'Not downloaded',
          instruction: `Click "Recheck" to download, or run: ollama pull ${model}`,
        });
      }
    }
  } catch {
    steps.push({
      id: 'model',
      label: `Model ${model}`,
      status: 'error',
      message: 'Check failed',
      instruction: `Run: ollama pull ${model}`,
    });
  }

  // Playwright (optional)
  try {
    require.resolve('playwright');
    steps.push({ id: 'playwright', label: 'Playwright (browser actions)', status: 'ok', message: 'Installed', optional: true });
  } catch {
    steps.push({
      id: 'playwright',
      label: 'Playwright (browser actions)',
      status: 'missing',
      message: 'Optional',
      instruction: 'For browser automation run: npm install && npx playwright install chromium',
      optional: true,
    });
  }

  const ready = steps.filter((s) => !s.optional).every((s) => s.status === 'ok');
  return { steps, ready };
}

/**
 * Synchronous get of last computed state (for IPC).
 */
export function getReadyState(): ReadyState {
  return cachedState;
}

/**
 * Initialize ready state in background (call from main after initDb).
 */
export function initReadyState(): void {
  checkReadyState().catch(() => {});
}
