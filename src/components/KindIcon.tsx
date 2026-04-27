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
