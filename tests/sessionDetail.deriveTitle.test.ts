import { describe, expect, it } from 'vitest';
import { deriveTitle } from '../src/replay/selectors/deriveTitle';
import type { Session, Span } from '../src/types/agent';

function mkSession(o: Partial<Session> = {}): Session {
  return {
    id: 'agent-jobs/de8f05d9-aaaa-bbbb-cccc-1234567890ab',
    source: 'claude-code',
    cwd: '/Users/me/code/myapp',
    startedAt: 1,
    lastActivityAt: 2,
    spanCount: 0,
    unparsedCount: 0,
    filePath: '/tmp/x.jsonl',
    ...o,
  };
}

function userMsg(text: string, ts = 100, isMeta = false, isSidechain = false): Span {
  return {
    id: 'u' + ts,
    sessionId: 'sess',
    timestamp: ts,
    isSidechain,
    action: { kind: 'user_message', text, isMeta },
    raw: {},
  };
}

describe('deriveTitle', () => {
  it('uses first non-meta user_message text when present', () => {
    const r = deriveTitle(mkSession(), [userMsg('Build OAuth refresh flow')]);
    expect(r.title).toBe('Build OAuth refresh flow');
    expect(r.source).toBe('user-message');
  });

  it('truncates user_message at 80 chars with ellipsis', () => {
    const long = 'a'.repeat(120);
    const r = deriveTitle(mkSession(), [userMsg(long)]);
    expect(r.title.length).toBeLessThanOrEqual(81); // 80 + ellipsis char
    expect(r.title.endsWith('…')).toBe(true);
    expect(r.source).toBe('user-message');
  });

  it('uses latest user_message when many', () => {
    const spans = [
      userMsg('second', 200),
      userMsg('first ask', 100),
      userMsg('third', 300),
    ];
    const r = deriveTitle(mkSession(), spans);
    expect(r.title).toBe('third');
  });

  it('skips meta user_message entries', () => {
    const spans = [userMsg('<system>', 100, true), userMsg('real ask', 200)];
    const r = deriveTitle(mkSession(), spans);
    expect(r.title).toBe('real ask');
  });

  it('strips leading > quote markers', () => {
    const r = deriveTitle(mkSession(), [userMsg('> tell me about X')]);
    expect(r.title).toBe('tell me about X');
  });

  it('collapses multiline to a single line', () => {
    const r = deriveTitle(mkSession(), [userMsg('hello\nworld\nfoo')]);
    expect(r.title).toBe('hello world foo');
  });

  it('falls back to cwd basename when no user_message', () => {
    const r = deriveTitle(mkSession({ cwd: '/Users/me/code/myapp' }), []);
    expect(r.title).toBe('myapp');
    expect(r.source).toBe('cwd');
  });

  it('falls back to cwd basename when only empty user_messages', () => {
    const r = deriveTitle(mkSession(), [userMsg('   ')]);
    expect(r.source).toBe('cwd');
    expect(r.title).toBe('myapp');
  });

  it('falls back to short id when no user_message and no cwd', () => {
    const r = deriveTitle(mkSession({ cwd: '', id: 'agent-jobs/de8f05d9aaaa' }), []);
    expect(r.source).toBe('id');
    expect(r.title).toBe('de8f05d9');
  });

  it('returns id source for short id when cwd missing', () => {
    const r = deriveTitle(mkSession({ cwd: '', id: 'abc12345' }), []);
    expect(r.title).toBe('abc12345');
    expect(r.source).toBe('id');
  });

  it('skips sidechain user_message entries (subagent prompts)', () => {
    const spans = [
      userMsg('main ask', 100),
      userMsg('subagent prompt', 200, false, true),
    ];
    const r = deriveTitle(mkSession(), spans);
    expect(r.title).toBe('main ask');
  });

  it('abbreviates [Image: source: ...] markers to [Image]', () => {
    const r = deriveTitle(mkSession(), [
      userMsg('look here [Image: source: /tmp/x.png] thanks'),
    ]);
    expect(r.title).toBe('look here [Image] thanks');
  });

  it('skips sidecar [Image]-only spans, prefers sibling text', () => {
    // Claude Code emits a separate `[text]` span containing just the
    // image cache marker at the same timestamp as the real prompt.
    const spans = [
      userMsg('the real prompt [Image #1] more text', 100),
      userMsg('[Image: source: /tmp/cache/1.png]', 100),
    ];
    const r = deriveTitle(mkSession(), spans);
    expect(r.title).toBe('the real prompt [Image] more text');
  });
});
