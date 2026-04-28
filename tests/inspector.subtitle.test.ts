import { describe, expect, it } from 'vitest';
import { resolveSubtitle } from '../src/inspector/subtitle';

describe('resolveSubtitle', () => {
  it('Flow + span selection → step N of T · KIND', () => {
    expect(
      resolveSubtitle({
        mode: 'replay',
        selection: { kind: 'span', sessionId: 's', spanId: 'sp' },
        currentOrdinal: 5,
        total: 1609,
        kindLabel: 'SKILL',
      }),
    ).toBe('Step 5 of 1,609 · SKILL');
  });

  it('Flow + auto-follow no selection → "Auto-following · step N"', () => {
    expect(
      resolveSubtitle({
        mode: 'replay',
        selection: null,
        autoFollow: true,
        currentOrdinal: 5,
      }),
    ).toBe('Auto-following · step 5');
  });

  it('Flow + nothing → "Pick anything to inspect"', () => {
    expect(resolveSubtitle({ mode: 'replay', selection: null })).toBe(
      'Pick anything to inspect',
    );
  });

  it('Swimlane + session → "Session · …"', () => {
    expect(
      resolveSubtitle({
        mode: 'swimlane',
        selection: { kind: 'session', sessionId: 's' },
        sessionLabel: 'agent-viz',
      }),
    ).toBe('Session · agent-viz');
  });

  it('Overview + agent → "Agent · …"', () => {
    expect(
      resolveSubtitle({
        mode: 'overview',
        selection: { kind: 'agent', sessionId: 's', agentId: 'a' },
        agentLabel: 'main',
      }),
    ).toBe('Agent · main');
  });
});
