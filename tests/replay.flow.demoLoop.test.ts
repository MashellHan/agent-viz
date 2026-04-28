import { describe, expect, it } from 'vitest';
import { buildDemoSpans, DEMO_DURATION_MS, DEMO_BEAT_COUNT } from '../src/replay/flow/demoLoop';

describe('flow demo loop (empty-corpus baked session)', () => {
  it('declares duration 30s and 9 beats as constants', () => {
    expect(DEMO_DURATION_MS).toBe(30_000);
    expect(DEMO_BEAT_COUNT).toBe(9);
  });

  it('builds exactly 9 spans starting at user_message and ending at assistant_text', () => {
    const spans = buildDemoSpans();
    expect(spans).toHaveLength(9);
    expect(spans[0].action.kind).toBe('user_message');
    expect(spans[spans.length - 1].action.kind).toBe('assistant_text');
  });

  it('total span runtime equals DEMO_DURATION_MS', () => {
    const spans = buildDemoSpans();
    expect(spans[spans.length - 1].timestamp - spans[0].timestamp).toBe(DEMO_DURATION_MS);
  });

  it('beats include the canonical kinds called out in the design (showcase variety)', () => {
    const spans = buildDemoSpans();
    const kinds = spans.map((s) => s.action.kind);
    for (const k of [
      'user_message',
      'assistant_thinking',
      'todo_update',
      'file_read',
      'grep',
      'file_edit',
      'bash',
      'skill_invoke',
      'assistant_text',
    ]) {
      expect(kinds).toContain(k);
    }
  });

  it('every span has a unique id and the demo sessionId', () => {
    const spans = buildDemoSpans();
    const ids = new Set(spans.map((s) => s.id));
    expect(ids.size).toBe(spans.length);
    for (const s of spans) {
      expect(s.sessionId).toBe('demo');
      expect(s.isSidechain).toBe(false);
    }
  });
});
