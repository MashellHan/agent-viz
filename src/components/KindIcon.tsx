/**
 * KindIcon — single source of truth for AgentAction → (icon, color).
 * Per docs/DESIGN-SYSTEM.md § AgentAction → icon mapping.
 */

import {
  Brain,
  CircleQuestionMark,
  FilePen,
  FilePlus,
  FileText,
  FolderSearch,
  GitBranch,
  GitMerge,
  Globe,
  ListChecks,
  MessageSquare,
  PlugZap,
  Search,
  SearchCode,
  Sparkles,
  Terminal,
  User,
  Webhook,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { AgentActionKind } from '../types/agent';

interface KindMeta {
  icon: LucideIcon;
  color: string;
  label: string;
}

/**
 * Literal-hex mirror of `KIND_META[k].color`, resolved against the
 * dark-theme replay palette. Source of truth for any **Canvas2D** consumer
 * (lane bands, debug overlays, minimaps): Canvas2D silently drops `var(...)`
 * colors and falls back to `#000000`/previous fillStyle, which was the
 * iter-2 Sev1 root cause for the empty-rectangle bug. DOM consumers should
 * keep using the CSS-var `KIND_META[k].color` so themes can re-skin them.
 *
 * Keep this table in lockstep with `KIND_META` below — the regression test
 * `tests/replay.flow.kindMetaHex.test.ts` enforces the key set + every value
 * being a literal hex (never `var(...)`).
 */
export const KIND_META_HEX: Record<AgentActionKind, string> = {
  user_message:        '#D7D8DC', // --text-body (dark theme)
  assistant_text:      '#D7D8DC',
  assistant_thinking:  '#9CA0A8', // --text-secondary
  file_read:           '#D7D8DC',
  file_edit:           '#0A84FF', // --accent
  file_write:          '#0A84FF',
  bash:                '#F4F5F7', // --text-primary
  grep:                '#9CA0A8',
  glob:                '#9CA0A8',
  todo_update:         '#D7D8DC',
  web_fetch:           '#D7D8DC',
  web_search:          '#D7D8DC',
  mcp_tool_call:       '#64D2FF', // --kind-mcp
  skill_invoke:        '#CB75F4', // --kind-skill-replay (warmer for dark teal bg)
  subagent_dispatch:   '#FF9F0A', // --kind-subagent
  subagent_return:     '#FF9F0A',
  hook_fired:          '#FF375F', // --kind-hook
  tool_other:          '#9CA0A8',
  unknown:             '#6B6C72', // --text-tertiary
};

export const KIND_META: Record<AgentActionKind, KindMeta> = {
  user_message: { icon: User, color: 'var(--text-body)', label: 'USER' },
  assistant_text: { icon: MessageSquare, color: 'var(--text-body)', label: 'ASSISTANT' },
  assistant_thinking: { icon: Brain, color: 'var(--text-secondary)', label: 'THINKING' },
  file_read: { icon: FileText, color: 'var(--text-body)', label: 'READ' },
  file_edit: { icon: FilePen, color: 'var(--accent)', label: 'EDIT' },
  file_write: { icon: FilePlus, color: 'var(--accent)', label: 'WRITE' },
  bash: { icon: Terminal, color: 'var(--text-primary)', label: 'BASH' },
  grep: { icon: Search, color: 'var(--text-secondary)', label: 'GREP' },
  glob: { icon: FolderSearch, color: 'var(--text-secondary)', label: 'GLOB' },
  todo_update: { icon: ListChecks, color: 'var(--text-body)', label: 'TODO' },
  web_fetch: { icon: Globe, color: 'var(--text-body)', label: 'FETCH' },
  web_search: { icon: SearchCode, color: 'var(--text-body)', label: 'SEARCH' },
  mcp_tool_call: { icon: PlugZap, color: 'var(--kind-mcp)', label: 'MCP' },
  skill_invoke: { icon: Sparkles, color: 'var(--kind-skill)', label: 'SKILL' },
  subagent_dispatch: { icon: GitBranch, color: 'var(--kind-subagent)', label: 'SUBAGENT' },
  subagent_return: { icon: GitMerge, color: 'var(--kind-subagent)', label: 'RETURN' },
  hook_fired: { icon: Webhook, color: 'var(--kind-hook)', label: 'HOOK' },
  tool_other: { icon: Wrench, color: 'var(--text-secondary)', label: 'TOOL' },
  unknown: { icon: CircleQuestionMark, color: 'var(--text-tertiary)', label: 'UNKNOWN' },
};

export function KindIcon({ kind, size = 16 }: { kind: AgentActionKind; size?: number }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return <Icon size={size} color={meta.color} aria-hidden="true" strokeWidth={1.5} />;
}
