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
 * Batch primer for the swimlane: prime N lanes in one round-trip rather than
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
