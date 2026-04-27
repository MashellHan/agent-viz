/** Sub-lane derivation logic. */
import { describe, it, expect } from 'vitest';
import { deriveSubLaneState, AUTO_COLLAPSE_MS } from '../src/swimlane/sublane';
import type { Span, AgentAction } from '../src/types/agent';

function span(id: string, ts: number, action: AgentAction, isSidechain = false): Span {
  return { id, sessionId: 'sess', timestamp: ts, isSidechain, action, raw: {} };
}

const dispatch: AgentAction = { kind: 'subagent_dispatch', agentType: 'general', prompt: 'go' };
const ret: AgentAction = { kind: 'subagent_return', parentSpanId: 'p1', ok: true };
const bash: AgentAction = { kind: 'bash', command: 'ls', timedOut: false };

describe('deriveSubLaneState', () => {
  it('returns closed when no dispatch', () => {
    const r = deriveSubLaneState([span('1', 100, bash)], 1000);
    expect(r.open).toBe(false);
  });

  it('opens after a dispatch with no return', () => {
    const now = 1000;
    const r = deriveSubLaneState([span('1', now - 1000, dispatch)], now);
    expect(r.open).toBe(true);
    expect(r.dispatchedAtMs).toBe(now - 1000);
  });

  it('closes after matching return', () => {
    const r = deriveSubLaneState(
      [span('1', 100, dispatch), span('2', 500, ret)],
      1000,
    );
    expect(r.open).toBe(false);
    expect(r.returnedAtMs).toBe(500);
  });

  it('auto-collapses after AUTO_COLLAPSE_MS quiet', () => {
    const dispatchedAt = 1000;
    const now = dispatchedAt + AUTO_COLLAPSE_MS + 5000;
    const r = deriveSubLaneState([span('1', dispatchedAt, dispatch)], now);
    expect(r.open).toBe(false);
  });

  it('keeps open while sidechain spans keep arriving', () => {
    const dispatchedAt = 1000;
    const now = dispatchedAt + AUTO_COLLAPSE_MS + 1000;
    const r = deriveSubLaneState(
      [
        span('1', dispatchedAt, dispatch),
        span('2', now - 1000, bash, true),
      ],
      now,
    );
    expect(r.open).toBe(true);
  });
});
