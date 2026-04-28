/**
 * aggregateFilesTouched — session-wide aggregation of file operations.
 *
 * Sources:
 *  - file_edit / file_write spans → mapped to 'edit' / 'write'.
 *  - bash spans whose command parses via parseBashFileOp →
 *    'rm' | 'mv' | 'touch' | 'cp' | 'mkdir'. Parse failures silently dropped
 *    per AC36.
 *
 * Returned shape per row:
 *   { path, ops[], firstAt, lastAt, count }
 *
 * `count` increments per matching span (not per unique op). `ops` is a
 * deduped, insertion-ordered list of ops applied to this path. Sorted by
 * `lastAt` desc; ties broken by path alpha for determinism.
 */

import type { Span } from '../../types/agent';
import { parseBashFileOp, type FileOp as BashFileOp } from './parseBashFileOp';

export type FileOpKind = 'edit' | 'write' | BashFileOp;

export interface FileTouchedRow {
  path: string;
  ops: FileOpKind[];
  firstAt: number;
  lastAt: number;
  count: number;
}

export function aggregateFilesTouched(spans: Span[]): FileTouchedRow[] {
  const rows = new Map<string, FileTouchedRow>();

  function record(path: string, op: FileOpKind, ts: number) {
    if (!path) return;
    const existing = rows.get(path);
    if (!existing) {
      rows.set(path, {
        path,
        ops: [op],
        firstAt: ts,
        lastAt: ts,
        count: 1,
      });
      return;
    }
    existing.count += 1;
    if (ts < existing.firstAt) existing.firstAt = ts;
    if (ts > existing.lastAt) existing.lastAt = ts;
    if (!existing.ops.includes(op)) existing.ops.push(op);
  }

  for (const sp of spans) {
    const a = sp.action;
    if (a.kind === 'file_edit') {
      record(a.filePath, 'edit', sp.timestamp);
    } else if (a.kind === 'file_write') {
      record(a.filePath, 'write', sp.timestamp);
    } else if (a.kind === 'bash') {
      const parsed = parseBashFileOp(a.command);
      if (!parsed) continue; // silent drop — AC36
      for (const p of parsed.paths) record(p, parsed.op, sp.timestamp);
    }
  }

  return Array.from(rows.values()).sort((a, b) => {
    if (b.lastAt !== a.lastAt) return b.lastAt - a.lastAt;
    return a.path.localeCompare(b.path);
  });
}
