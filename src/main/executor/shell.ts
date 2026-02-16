import { spawn } from 'child_process';
import type { ActionEnvelope } from '../rap/types.js';
import { resolvePathRef } from '../permissions/pathScope.js';
import { isCommandAllowed, validateShellArgs } from '../safety/commandValidator.js';
import type { ExecutionResult } from './dispatcher.js';

const MAX_OUTPUT = 1024 * 1024; // 1MB

export async function executeShell(action: ActionEnvelope): Promise<ExecutionResult> {
  const payload = action.payload as { cwd: { path: string; scope_id: string }; command: string; args: string[] };
  const { cwd, command, args } = payload;
  if (!command || !isCommandAllowed(command)) {
    throw new Error(`Command not allowed: ${command}`);
  }
  if (!validateShellArgs(command, args ?? [])) {
    throw new Error('Arguments not allowed');
  }
  const cwdResolved = resolvePathRef(cwd);
  const timeoutMs = action.timeout_ms ?? 120000;

  return new Promise((resolve, reject) => {
    const proc = spawn(command, args ?? [], {
      cwd: cwdResolved,
      shell: false,
      env: { ...process.env },
    });
    let stdout = '';
    let stderr = '';
    const timeout = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error('Command timeout'));
    }, timeoutMs);

    proc.stdout?.on('data', (chunk: Buffer) => {
      if (stdout.length + chunk.length <= MAX_OUTPUT) stdout += chunk.toString();
    });
    proc.stderr?.on('data', (chunk: Buffer) => {
      if (stderr.length + chunk.length <= MAX_OUTPUT) stderr += chunk.toString();
    });
    proc.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
    proc.on('close', (code, signal) => {
      clearTimeout(timeout);
      resolve({
        data: { stdout, stderr, exitCode: code, signal: signal ?? undefined },
        logs: [
          { level: 'info', message: `Exit ${code}`, ts: new Date().toISOString() },
        ],
      });
    });
  });
}
