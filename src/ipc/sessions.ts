/**
 * Typed IPC client. All Tauri command wrapping lives here so feature code
 * never touches `invoke()` directly. Future adapters (codex-cli, cursor)
 * can swap their ingest layer without rippling through the UI.
 */

import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import type { Session, Span } from '../types/agent';

export async function listSessions(): Promise<Session[]> {
  return invoke<Session[]>('list_sessions');
}

export async function getSessionSpans(
  sessionId: string,
  since?: number,
): Promise<Span[]> {
  return invoke<Span[]>('get_session_spans', { sessionId, since });
}

/**
 * Bounded tail-from-EOF read for the Flow live cockpit cold render
 * (flow-live-activity AC4). Returns at most `maxSpans` parsed spans and the
 * actual disk bytes consumed so the cockpit can verify the budget held.
 *
 * Defaults (Rust side, when null): 256 KB / 500 spans per spec § 4.2.
 */
export interface SessionTailPayload {
  spans: Span[];
  bytesRead: number;
  fileSize: number;
  trimmedPartialHead: boolean;
}

export async function getSessionTail(
  sessionId: string,
  maxBytes?: number,
  maxSpans?: number,
): Promise<SessionTailPayload> {
  return invoke<SessionTailPayload>('get_session_tail', {
    sessionId,
    maxBytes: maxBytes ?? null,
    maxSpans: maxSpans ?? null,
  });
}

/**
 * Batch primer: prime N session frame caches in one round-trip rather than
 * fanning out N parallel `get_session_spans` calls. Returns sessionId →
 * Span[] (sessions with no spans since `since` are simply absent from the map).
 */
export async function getRecentSpans(
  sessionIds: string[],
  sinceMs: number,
): Promise<Record<string, Span[]>> {
  return invoke<Record<string, Span[]>>('get_recent_spans', {
    sessionIds,
    sinceMs,
  });
}

export async function rescan(): Promise<[number, number]> {
  return invoke<[number, number]>('rescan');
}

export function onSessionListChanged(cb: () => void): Promise<UnlistenFn> {
  return listen('session-list-changed', () => cb());
}

export function onSessionUpdated(
  cb: (sessionId: string) => void,
): Promise<UnlistenFn> {
  return listen<string>('session-updated', (e) => cb(e.payload));
}
