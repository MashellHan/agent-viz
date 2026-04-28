/**
 * Inspector subtitle resolver — pure (no React, no store).
 * See docs/features/flow-layout-redesign/02-design.md §3.7.
 */
import type { Selection } from '../replay/store';
import type { CenterMode } from '../replay/ModeTabs';

export interface SubtitleArgs {
  mode: CenterMode;
  selection: Selection;
  /** Active span ordinal (1-indexed) for Flow auto-follow display. */
  currentOrdinal?: number;
  total?: number;
  kindLabel?: string;
  autoFollow?: boolean;
  /** For session selection — the basename. */
  sessionLabel?: string;
  /** For agent selection — the agent type. */
  agentLabel?: string;
}

export function resolveSubtitle(args: SubtitleArgs): string {
  const { mode, selection, currentOrdinal, total, kindLabel, autoFollow, sessionLabel, agentLabel } = args;
  if (mode === 'replay') {
    if (selection?.kind === 'span' && currentOrdinal != null && total != null) {
      return `Step ${currentOrdinal.toLocaleString()} of ${total.toLocaleString()}${kindLabel ? ` · ${kindLabel}` : ''}`;
    }
    if (autoFollow && currentOrdinal != null) {
      return `Auto-following · step ${currentOrdinal.toLocaleString()}`;
    }
    if (selection == null) return 'Pick anything to inspect';
    return 'Inspector';
  }
  if (mode === 'swimlane') {
    if (selection?.kind === 'session' && sessionLabel) return `Session · ${sessionLabel}`;
    if (selection?.kind === 'span' && sessionLabel) return `Session · ${sessionLabel}`;
    return 'Pick anything to inspect';
  }
  if (mode === 'overview') {
    if (selection?.kind === 'agent' && agentLabel) return `Agent · ${agentLabel}`;
    return 'Pick anything to inspect';
  }
  return 'Pick anything to inspect';
}
