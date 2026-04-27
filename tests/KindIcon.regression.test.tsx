/**
 * Regression test for the iter-1 white-screen bug.
 *
 * lucide-react@1.11.0 renamed `FilePlus2` → `FilePlus` and `HelpCircle` →
 * `CircleQuestionMark`. The previous KindIcon.tsx imported the old names,
 * which resolved to `undefined` at runtime. Rendering `<undefined/>` throws
 * "Element type is invalid" — under StrictMode this killed the entire React
 * root and the Tauri webview painted nothing (white screen).
 *
 * QA's Playwright tests didn't catch it because the failure path required a
 * span of one of the affected kinds (`file_write` / `unknown`) to actually
 * render, AND the QA mocks happened not to hit those paths reliably.
 *
 * This test guarantees every entry in KIND_META resolves to a real
 * component AND mounts without throwing — for every AgentActionKind.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KIND_META, KindIcon } from '../src/components/KindIcon';
import type { AgentActionKind } from '../src/types/agent';

const ALL_KINDS: AgentActionKind[] = [
  'user_message',
  'assistant_text',
  'assistant_thinking',
  'file_read',
  'file_edit',
  'file_write',
  'bash',
  'grep',
  'glob',
  'todo_update',
  'web_fetch',
  'web_search',
  'mcp_tool_call',
  'skill_invoke',
  'subagent_dispatch',
  'subagent_return',
  'hook_fired',
  'tool_other',
  'unknown',
];

describe('KindIcon — every kind has a defined, mountable icon (white-screen regression)', () => {
  it('KIND_META covers every AgentActionKind', () => {
    for (const k of ALL_KINDS) {
      expect(KIND_META[k], `missing meta for ${k}`).toBeDefined();
    }
  });

  it.each(ALL_KINDS)('icon for %s is defined (not undefined)', (kind) => {
    const meta = KIND_META[kind];
    // The exact failure mode of the white-screen bug: the icon was
    // `undefined` because the named import did not exist in the installed
    // lucide-react version.
    expect(meta.icon, `KIND_META[${kind}].icon is undefined`).toBeDefined();
    expect(typeof meta.icon).not.toBe('undefined');
  });

  it.each(ALL_KINDS)('renders <KindIcon kind="%s"/> without throwing', (kind) => {
    expect(() => render(<KindIcon kind={kind} />)).not.toThrow();
  });
});
