import path from 'path';
import fs from 'fs';
import { getDb } from '../db/index.js';

/**
 * Resolve path to canonical absolute path. Throws if path does not exist.
 */
export function canonicalizePath(filePath: string): string {
  const resolved = path.resolve(filePath);
  const real = fs.realpathSync(resolved);
  return real;
}

/**
 * Get all folder scopes (id -> canonical path).
 */
export function getFolderScopes(): Map<string, string> {
  const db = getDb();
  const rows = db.prepare('SELECT id, path FROM folder_scopes').all() as { id: string; path: string }[];
  const map = new Map<string, string>();
  for (const row of rows) {
    try {
      map.set(row.id, canonicalizePath(row.path));
    } catch {
      // skip invalid paths
    }
  }
  return map;
}

/**
 * First folder scope (id + path) for defaulting fs.list_dir / fs.search_text when the plan omits dir.
 */
export function getDefaultScope(): { id: string; path: string } | null {
  const db = getDb();
  const row = db.prepare('SELECT id, path FROM folder_scopes LIMIT 1').get() as { id: string; path: string } | undefined;
  if (!row?.id || !row?.path) return null;
  try {
    return { id: row.id, path: canonicalizePath(row.path) };
  } catch {
    return null;
  }
}

/**
 * Check that canonicalPath is inside one of the allowed scope paths.
 */
export function isPathInScopes(canonicalPath: string, scopeId: string): boolean {
  const scopes = getFolderScopes();
  const scopePath = scopes.get(scopeId);
  if (!scopePath) return false;
  const normalized = path.normalize(canonicalPath);
  const scopeNorm = path.normalize(scopePath);
  return normalized === scopeNorm || normalized.startsWith(scopeNorm + path.sep);
}

/**
 * Resolve PathRef to canonical path and verify it is within scope.
 */
export function resolvePathRef(pathRef: { path: string; scope_id: string }): string {
  if (!pathRef || typeof pathRef.path !== 'string' || typeof pathRef.scope_id !== 'string') {
    throw new Error('Invalid path ref: path and scope_id are required');
  }
  const canonical = canonicalizePath(pathRef.path);
  if (!isPathInScopes(canonical, pathRef.scope_id)) {
    throw new Error(`Path ${canonical} is not inside approved scope ${pathRef.scope_id}`);
  }
  return canonical;
}
