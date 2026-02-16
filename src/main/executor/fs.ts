import fs from 'fs';
import path from 'path';
import type { ActionEnvelope } from '../rap/types.js';
import { getDefaultScope, resolvePathRef } from '../permissions/pathScope.js';
import type { ExecutionResult } from './dispatcher.js';

const MAX_BYTES_DEFAULT = 200_000;
const MAX_ENTRIES_DEFAULT = 500;
const MAX_MATCHES_DEFAULT = 200;

export async function executeFs(action: ActionEnvelope): Promise<ExecutionResult> {
  const { type, payload } = action;
  const timeoutMs = action.timeout_ms ?? 15000;

  const run = async (): Promise<ExecutionResult> => {
    switch (type) {
      case 'fs.read_file': {
        const file = payload.file as { path?: string; scope_id?: string } | undefined;
        if (!file?.path || !file?.scope_id) throw new Error('fs.read_file: payload.file with path and scope_id is required');
        const maxBytes = (payload.max_bytes as number) ?? MAX_BYTES_DEFAULT;
        const resolved = resolvePathRef(file as { path: string; scope_id: string });
        const content = fs.readFileSync(resolved, 'utf8');
        const truncated = content.length > maxBytes ? content.slice(0, maxBytes) : content;
        return { data: { content: truncated, truncated: content.length > maxBytes } };
      }
      case 'fs.write_file': {
        const file = payload.file as { path?: string; scope_id?: string } | undefined;
        if (!file?.path || !file?.scope_id) throw new Error('fs.write_file: payload.file with path and scope_id is required');
        const mode = (payload.mode as 'patch' | 'replace') ?? 'replace';
        const patch = payload.patch as { format: string; diff: string } | undefined;
        const resolved = resolvePathRef(file as { path: string; scope_id: string });
        if (mode === 'patch' && patch?.diff) {
          const current = fs.existsSync(resolved) ? fs.readFileSync(resolved, 'utf8') : '';
          const patched = applyUnifiedPatch(current, patch.diff);
          fs.writeFileSync(resolved, patched);
          return { data: { bytesWritten: Buffer.byteLength(patched) } };
        }
        if (mode === 'replace' && patch?.diff) {
          fs.writeFileSync(resolved, patch.diff);
          return { data: { bytesWritten: Buffer.byteLength(patch.diff) } };
        }
        throw new Error('fs.write_file requires patch.diff');
      }
      case 'fs.list_dir': {
        let dir = payload.dir as { path?: string; scope_id?: string } | undefined;
        if (!dir?.path || !dir?.scope_id) {
          const def = getDefaultScope();
          if (def) dir = { path: def.path, scope_id: def.id };
          else throw new Error('fs.list_dir: payload.dir with path and scope_id is required. Add a folder in Settings > Folder scopes.');
        }
        const recursive = (payload.recursive as boolean) ?? false;
        const maxEntries = (payload.max_entries as number) ?? MAX_ENTRIES_DEFAULT;
        const resolved = resolvePathRef(dir as { path: string; scope_id: string });
        const entries = listDir(resolved, recursive, maxEntries);
        return { data: { entries } };
      }
      case 'fs.search_text': {
        let dir = payload.dir as { path?: string; scope_id?: string } | undefined;
        if (!dir?.path || !dir?.scope_id) {
          const def = getDefaultScope();
          if (def) dir = { path: def.path, scope_id: def.id };
          else throw new Error('fs.search_text: payload.dir with path and scope_id is required. Add a folder in Settings > Folder scopes.');
        }
        const query = payload.query as string;
        const fileGlob = (payload.file_glob as string) ?? '*';
        const maxMatches = (payload.max_matches as number) ?? MAX_MATCHES_DEFAULT;
        const resolved = resolvePathRef(dir as { path: string; scope_id: string });
        const matches = searchText(resolved, query, fileGlob, maxMatches);
        return { data: { matches } };
      }
      default:
        throw new Error(`Unknown fs action: ${type}`);
    }
  };

  return await withTimeout(run(), timeoutMs);
}

function listDir(dirPath: string, recursive: boolean, maxEntries: number): string[] {
  const result: string[] = [];
  function walk(dir: string): void {
    if (result.length >= maxEntries) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      if (result.length >= maxEntries) break;
      const full = path.join(dir, e.name);
      result.push(full);
      if (recursive && e.isDirectory() && !e.name.startsWith('.')) {
        try {
          walk(full);
        } catch {
          // skip permission denied
        }
      }
    }
  }
  walk(dirPath);
  return result;
}

function searchText(dirPath: string, query: string, _fileGlob: string, maxMatches: number): { path: string; line: number; text: string }[] {
  const results: { path: string; line: number; text: string }[] = [];
  function walk(dir: string): void {
    if (results.length >= maxMatches) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      if (results.length >= maxMatches) break;
      const full = path.join(dir, e.name);
      if (e.isDirectory() && !e.name.startsWith('.')) {
        try {
          walk(full);
        } catch {
          // skip
        }
      } else if (e.isFile()) {
        try {
          const content = fs.readFileSync(full, 'utf8');
          const lines = content.split('\n');
          for (let i = 0; i < lines.length && results.length < maxMatches; i++) {
            if (lines[i].includes(query)) {
              results.push({ path: full, line: i + 1, text: lines[i].trim() });
            }
          }
        } catch {
          // skip binary or unreadable
        }
      }
    }
  }
  walk(dirPath);
  return results;
}

function applyUnifiedPatch(original: string, diff: string): string {
  const lines = original.split('\n');
  const diffLines = diff.split('\n');
  const result: string[] = [];
  let i = 0;
  let lineIdx = 0;
  while (i < diffLines.length) {
    const line = diffLines[i];
    const match = line.match(/^@@ -(\d+),?\d* \+(\d+),?\d* @@/);
    if (match) {
      const start = parseInt(match[2], 10) - 1;
      while (lineIdx < start && lineIdx < lines.length) {
        result.push(lines[lineIdx]);
        lineIdx++;
      }
      i++;
      while (i < diffLines.length && !diffLines[i].startsWith('@@')) {
        const d = diffLines[i];
        if (d.startsWith('+') && !d.startsWith('+++')) {
          result.push(d.slice(1));
        } else if (d.startsWith('-') && !d.startsWith('---')) {
          lineIdx++;
        } else if (d.startsWith(' ') || d.length === 0) {
          result.push(d.slice(1));
          lineIdx++;
        }
        i++;
      }
      continue;
    }
    i++;
  }
  while (lineIdx < lines.length) {
    result.push(lines[lineIdx]);
    lineIdx++;
  }
  return result.join('\n');
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}
