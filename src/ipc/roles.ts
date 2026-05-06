/**
 * Typed IPC wrapper for agent-roster discovery.
 *
 * Backend: `list_agent_roles` reads `<cwd>/.claude/agents/*.md` and
 * returns the file stems. The renderer normalizes ordering via
 * `roleRoster.ts → orderRoster()`. Any failure (no Tauri shell, no agent
 * dir) silently returns the canonical fallback.
 *
 * Called once at app startup; result is cached in the replay store.
 */
import { invoke } from '@tauri-apps/api/core';
import { CANONICAL_ROLES, orderRoster } from '../replay/selectors/roleRoster';

export async function listAgentRoles(): Promise<string[]> {
  try {
    const raw = await invoke<string[]>('list_agent_roles');
    if (!Array.isArray(raw) || raw.length === 0) {
      return [...CANONICAL_ROLES];
    }
    return orderRoster(raw);
  } catch {
    return [...CANONICAL_ROLES];
  }
}
