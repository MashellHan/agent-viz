/**
 * Regression test for the iter-2 white-screen Sev1 (round 2).
 *
 * After the lucide-icon fix, the app still rendered blank in the Tauri
 * webview. Root cause: the parser emits some `file_read` actions with
 * `filePath: undefined` (malformed entries in the wild — observed on
 * real ~/.claude/projects/ data). `midEllipsize(undefined)` then threw
 * `TypeError: undefined is not an object (evaluating 's.length')` inside
 * SpanRow render, which propagated up and crashed the entire React root.
 *
 * Why QA's mocks missed it: the fixtures only contained well-formed
 * file_read entries with a string filePath. Real-world data has nulls.
 *
 * Fix: `midEllipsize` and `truncate` are now null-safe — they render
 * `(unknown)` / empty string instead of throwing. The "one bad span
 * blanks the whole app" failure mode is what we're regressing.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpanRow } from '../src/components/SpanRow';
import type { Span } from '../src/types/agent';

function makeSpan(action: Partial<Span['action']> & { kind: string }): Span {
  return {
    id: 's1',
    sessionId: 'sess',
    ts: Date.now(),
    action: action as Span['action'],
    raw: {},
  };
}

describe('SpanRow — defensive against malformed actions (white-screen regression iter-2)', () => {
  it('file_read with undefined filePath does not throw', () => {
    const span = makeSpan({ kind: 'file_read', filePath: undefined as unknown as string });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });

  it('file_edit with null filePath does not throw', () => {
    const span = makeSpan({ kind: 'file_edit', filePath: null as unknown as string });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });

  it('file_write with undefined filePath does not throw', () => {
    const span = makeSpan({ kind: 'file_write', filePath: undefined as unknown as string });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });

  it('web_fetch with undefined url does not throw', () => {
    const span = makeSpan({ kind: 'web_fetch', url: undefined as unknown as string, ok: true });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });

  it('user_message with undefined text does not throw', () => {
    const span = makeSpan({ kind: 'user_message', text: undefined as unknown as string, isMeta: false });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });

  it('assistant_text with null text does not throw', () => {
    const span = makeSpan({ kind: 'assistant_text', text: null as unknown as string });
    expect(() => render(<SpanRow span={span} />)).not.toThrow();
  });
});
