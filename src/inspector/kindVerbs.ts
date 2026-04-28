/**
 * Per-kind action chips for the Inspector actions row (AC16: never empty).
 * Extracted from `StepInspector.kindVerbs` so Inspector can reuse it across
 * Flow / Swimlane / Overview.
 *
 * The `unknown` case ships a "Copy raw JSON" verb so the actions row is
 * never empty (per 02-design.md §3.5 and AC16).
 */
import type { AgentAction } from '../types/agent';

export interface VerbChip {
  id: string;
  label: string;
  icon: string;
  onClick?: () => void;
  disabled?: boolean;
  tooltip?: string;
}

function copyToClipboard(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
}

function safeStringify(v: unknown): string {
  try {
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}

export function kindVerbs(action: AgentAction): VerbChip[] {
  switch (action.kind) {
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return [
        { id: 'open-finder', label: 'Open in Finder', icon: '↗', onClick: () => copyToClipboard(action.filePath ?? '') },
        { id: 'copy-path', label: 'Copy path', icon: '📋', onClick: () => copyToClipboard(action.filePath ?? '') },
      ];
    case 'bash':
      return [
        { id: 'copy-cmd', label: 'Copy command', icon: '📋', onClick: () => copyToClipboard(action.command ?? '') },
        ...(action.stdout
          ? [{ id: 'copy-stdout', label: 'Copy stdout', icon: '📋', onClick: () => copyToClipboard(action.stdout ?? '') } as VerbChip]
          : []),
      ];
    case 'mcp_tool_call':
      return [
        { id: 'copy-args', label: 'Copy args', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.args)) },
        { id: 'copy-result', label: 'Copy result', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.result)) },
      ];
    case 'subagent_dispatch':
      return [
        {
          id: 'open-child',
          label: 'Open child session',
          icon: '↪',
          disabled: !action.childSessionId,
          tooltip: action.childSessionId ? 'Open the child session as a new replay' : 'Child session not in index',
        },
        { id: 'copy-prompt', label: 'Copy prompt', icon: '📋', onClick: () => copyToClipboard(action.prompt ?? '') },
      ];
    case 'subagent_return':
      return [{ id: 'jump-dispatch', label: 'Jump to dispatch', icon: '↑' }];
    case 'assistant_text':
    case 'assistant_thinking':
    case 'user_message':
      return [{ id: 'copy-text', label: 'Copy text', icon: '📋', onClick: () => copyToClipboard(action.text ?? '') }];
    case 'web_fetch':
      return action.url
        ? [{ id: 'open-url', label: 'Open URL', icon: '↗', onClick: () => copyToClipboard(action.url) }]
        : [{ id: 'copy-raw', label: 'Copy raw JSON', icon: '📋', onClick: () => copyToClipboard(safeStringify(action)) }];
    case 'web_search':
      return [{ id: 'copy-query', label: 'Copy query', icon: '📋', onClick: () => copyToClipboard(action.query ?? '') }];
    case 'skill_invoke':
      return [{ id: 'copy-skill', label: 'Copy skill name', icon: '📋', onClick: () => copyToClipboard(action.skillName ?? '') }];
    case 'grep':
    case 'glob':
      return [{ id: 'copy-pattern', label: 'Copy pattern', icon: '📋', onClick: () => copyToClipboard(action.pattern ?? '') }];
    case 'todo_update':
      return [{ id: 'copy-todos', label: 'Copy todos', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.todos)) }];
    case 'hook_fired':
      return [{ id: 'copy-payload', label: 'Copy payload', icon: '📋', onClick: () => copyToClipboard(safeStringify(action.payload)) }];
    case 'tool_other':
      return [{ id: 'copy-json', label: 'Copy as JSON', icon: '📋', onClick: () => copyToClipboard(safeStringify({ input: action.input, output: action.output })) }];
    case 'unknown':
      // AC16: actions row never empty. Per 02-design.md §3.5 the `unknown`
      // case ships a "Copy raw JSON" verb.
      return [{ id: 'copy-raw', label: 'Copy raw JSON', icon: '📋', onClick: () => copyToClipboard(safeStringify(action)) }];
  }
}
