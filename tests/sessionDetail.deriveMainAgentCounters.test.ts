/**
 * deriveMainAgentCounters — tier-split counters per spec AC1–AC13.
 *
 * Replaces the v0.4.11 single-flat counter with MAIN / SUB / TOTAL
 * buckets, weighted-token math, per-span cost resolution, active-vs-
 * wall-clock duration, and acompact-snapshot exclusion.
 */
import { describe, expect, it } from 'vitest';
import {
  ACTIVE_GAP_THRESHOLD_MS,
} from '../src/replay/selectors/deriveActiveDuration';
import {
  deriveMainAgentCounters,
  formatTokens,
} from '../src/replay/selectors/deriveMainAgentCounters';
import type { Session, Span } from '../src/types/agent';

const sess = (o: Partial<Session> = {}): Session => ({
  id: 's',
  source: 'claude-code',
  cwd: '/x',
  startedAt: 1_000,
  lastActivityAt: 2_000,
  spanCount: 0,
  unparsedCount: 0,
  filePath: '/x.jsonl',
  ...o,
});

const sp = (id: string, action: Span['action'], extra: Partial<Span> = {}): Span => ({
  id,
  sessionId: 's',
  timestamp: 1,
  isSidechain: false,
  action,
  raw: {},
  ...extra,
});

describe('deriveMainAgentCounters — empty / shape', () => {
  it('returns zeroed tier buckets for empty span list', () => {
    const c = deriveMainAgentCounters(sess(), []);
    // Empty tier → $0.00 (no traffic), distinct from `—` (unpriced traffic).
    expect(c.main).toEqual({ spans: 0, files: 0, tokens: 0, cost: 0 });
    expect(c.sub).toEqual({ spans: 0, files: 0, tokens: 0, cost: 0 });
    expect(c.total).toEqual({ spans: 0, files: 0, tokens: 0, cost: 0 });
    expect(c.acompact).toEqual({ spans: 0, tokens: 0 });
    expect(c.startedAt).toBe(1_000);
    expect(c.wallClockMs).toBe(1_000); // 2_000 − 1_000
    expect(c.activeMs).toBe(0);
  });

  it('back-compat: still exposes top-level spans/files/tokens/startedAt for legacy callers', () => {
    const c = deriveMainAgentCounters(sess(), [
      sp('a', { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }, {
        tokenUsage: { input: 100, output: 50, cacheRead: 10, cacheCreate: 5 },
      }),
    ]);
    // Legacy mirror = TOTAL (acompact-excluded).
    expect(c.spans).toBe(c.total.spans);
    expect(c.files).toBe(c.total.files);
    expect(c.tokens).toBe(c.total.tokens);
    expect(c.startedAt).toBe(1_000);
  });
});

describe('deriveMainAgentCounters — AC15(a) MAIN-only session', () => {
  it('puts everything in MAIN, leaves SUB at zero, TOTAL == MAIN', () => {
    const spans: Span[] = [
      sp('a', { kind: 'file_edit', filePath: '/a.ts', replaceAll: false }, {
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 1_000, output: 500, cacheRead: 200, cacheCreate: 100 },
      }),
      sp('b', { kind: 'file_write', filePath: '/b.ts' }, {
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 2_000, output: 100, cacheRead: 0, cacheCreate: 0 },
      }),
    ];
    const c = deriveMainAgentCounters(sess(), spans);
    expect(c.main.spans).toBe(2);
    expect(c.main.files).toBe(2);
    expect(c.sub.spans).toBe(0);
    expect(c.total.spans).toBe(2);
    expect(c.total.tokens).toBe(c.main.tokens);
    expect(c.total.cost).toBeCloseTo(c.main.cost!, 8);
  });
});

describe('deriveMainAgentCounters — AC15(b) MAIN+SUB session', () => {
  it('partitions MAIN vs SUB by isSidechain; TOTAL files dedupes overlap (AC10)', () => {
    const spans: Span[] = [
      // MAIN — touches /shared.ts and /m.ts
      sp('m1', { kind: 'file_edit', filePath: '/shared.ts', replaceAll: false }, {
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 1_000, output: 500, cacheRead: 0, cacheCreate: 0 },
      }),
      sp('m2', { kind: 'file_write', filePath: '/m.ts' }, {
        isSidechain: false,
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 200, output: 100, cacheRead: 0, cacheCreate: 0 },
      }),
      // SUB — touches /shared.ts (overlap!) and /s.ts
      sp('s1', { kind: 'file_edit', filePath: '/shared.ts', replaceAll: false }, {
        isSidechain: true,
        model: 'claude-opus-4-20251022',
        tokenUsage: { input: 5_000, output: 2_000, cacheRead: 1_000, cacheCreate: 0 },
      }),
      sp('s2', { kind: 'file_write', filePath: '/s.ts' }, {
        isSidechain: true,
        model: 'claude-opus-4-20251022',
        tokenUsage: { input: 3_000, output: 1_000, cacheRead: 0, cacheCreate: 0 },
      }),
    ];
    const c = deriveMainAgentCounters(sess(), spans);
    expect(c.main.spans).toBe(2);
    expect(c.main.files).toBe(2);
    expect(c.sub.spans).toBe(2);
    expect(c.sub.files).toBe(2);
    // TOTAL files = |union| = 3 (/shared.ts, /m.ts, /s.ts), NOT 4.
    expect(c.total.files).toBe(3);
    expect(c.total.spans).toBe(4);
    // Costs add (both MAIN and SUB have known models).
    expect(c.total.cost).toBeCloseTo(c.main.cost! + c.sub.cost!, 8);
  });
});

describe('deriveMainAgentCounters — AC15(c) acompact exclusion', () => {
  it('ignores spans whose raw.agentId starts with "acompact-" in MAIN/SUB/TOTAL', () => {
    const spans: Span[] = [
      sp('m1', { kind: 'file_edit', filePath: '/m.ts', replaceAll: false }, {
        tokenUsage: { input: 100, output: 50, cacheRead: 0, cacheCreate: 0 },
      }),
      // acompact "snapshot" — Rust merges these into the parent bucket
      // with isSidechain:true; raw.agentId distinguishes them.
      sp('ac1', { kind: 'user_message', text: 'snapshot', isMeta: true }, {
        isSidechain: true,
        tokenUsage: { input: 50_000, output: 0, cacheRead: 0, cacheCreate: 0 },
        raw: { agentId: 'acompact-deadbeef' },
      }),
      sp('ac2', { kind: 'assistant_text', text: 'compacted' }, {
        isSidechain: true,
        tokenUsage: { input: 10_000, output: 100, cacheRead: 0, cacheCreate: 0 },
        raw: { agentId: 'acompact-deadbeef' },
      }),
    ];
    const c = deriveMainAgentCounters(sess(), spans);
    expect(c.main.spans).toBe(1);
    expect(c.sub.spans).toBe(0); // ac1/ac2 excluded despite isSidechain:true
    expect(c.total.spans).toBe(1);
    expect(c.acompact.spans).toBe(2);
    expect(c.acompact.tokens).toBe(50_000 + 10_000 + 100);
  });
});

describe('deriveMainAgentCounters — AC15(d) unknown model → cost=null', () => {
  it('renders null cost when no MAIN spans carry a known/sourced model', () => {
    // No source on session, weird model id → lookupPricing returns null
    const spans: Span[] = [
      sp('m1', { kind: 'assistant_text', text: 'hi' }, {
        model: 'totally-unknown-vendor-x',
        tokenUsage: { input: 1_000, output: 500, cacheRead: 0, cacheCreate: 0 },
      }),
    ];
    // Mark the session source as one we have no defaults for so the
    // lookup truly returns null (claude-code source default would
    // otherwise rescue any model id).
    const c = deriveMainAgentCounters(
      sess({ source: 'cursor-agent' }),
      spans,
    );
    expect(c.main.cost).toBeNull();
    expect(c.total.cost).toBeNull();
  });

  it('AC mixed-known-unknown TOTAL: MAIN known + SUB unknown → MAIN cost set, TOTAL cost null', () => {
    const spans: Span[] = [
      sp('m1', { kind: 'assistant_text', text: 'hi' }, {
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 1_000, output: 500, cacheRead: 0, cacheCreate: 0 },
      }),
      sp('s1', { kind: 'assistant_text', text: 'sub' }, {
        isSidechain: true,
        model: 'totally-unknown-vendor-x',
        tokenUsage: { input: 5_000, output: 100, cacheRead: 0, cacheCreate: 0 },
      }),
    ];
    const c = deriveMainAgentCounters(
      sess({ source: 'cursor-agent' }),
      spans,
    );
    expect(c.main.cost).not.toBeNull();
    expect(c.sub.cost).toBeNull();
    expect(c.total.cost).toBeNull(); // mixed known+unknown → can't sum
  });
});

describe('deriveMainAgentCounters — AC15(e) active duration with mixed gaps', () => {
  it('sums only sub-threshold gaps; threshold = ACTIVE_GAP_THRESHOLD_MS', () => {
    const T = ACTIVE_GAP_THRESHOLD_MS;
    // Three gaps: 60s (active), 1h (idle), 30s (active)
    const t0 = 1_000_000;
    const spans: Span[] = [
      sp('a', { kind: 'assistant_text', text: '1' }, { timestamp: t0 }),
      sp('b', { kind: 'assistant_text', text: '2' }, { timestamp: t0 + 60_000 }),
      sp('c', { kind: 'assistant_text', text: '3' }, {
        timestamp: t0 + 60_000 + 60 * 60_000,
      }),
      sp('d', { kind: 'assistant_text', text: '4' }, {
        timestamp: t0 + 60_000 + 60 * 60_000 + 30_000,
      }),
    ];
    const c = deriveMainAgentCounters(
      sess({ startedAt: t0, lastActivityAt: t0 + 60_000 + 60 * 60_000 + 30_000 }),
      spans,
    );
    expect(c.activeMs).toBe(60_000 + 30_000); // the 1h gap excluded
    expect(c.wallClockMs).toBe(60_000 + 60 * 60_000 + 30_000);
    // sanity — threshold is wired to the exported constant
    expect(T).toBe(5 * 60_000);
  });
});

describe('deriveMainAgentCounters — AC2 weighted token formula matches pew TokenDelta', () => {
  it('tokens displayed = inputTokens + outputTokens + cachedInputTokens (pew sum)', () => {
    // pew: inputTokens = input + cacheCreate; cachedInputTokens = cacheRead
    // For a span with input=100, output=50, cacheRead=10, cacheCreate=5
    // displayed = (100 + 5) + 50 + 10 = 165 — same as the flat sum here
    // because the four-field flat sum equals the pew TokenDelta sum by
    // construction. The MEANINGFUL difference shows up in cost
    // weighting, which is covered by the cost tests.
    const c = deriveMainAgentCounters(sess(), [
      sp('a', { kind: 'assistant_text', text: 'x' }, {
        tokenUsage: { input: 100, output: 50, cacheRead: 10, cacheCreate: 5 },
      }),
    ]);
    expect(c.main.tokens).toBe(165);
  });
});

describe('deriveMainAgentCounters — AC12 robustness', () => {
  it('tolerates spans with tokenUsage = undefined (counts span, contributes 0 to tokens/cost)', () => {
    const spans: Span[] = [
      sp('a', { kind: 'assistant_text', text: 'x' }), // no tokenUsage
      sp('b', { kind: 'assistant_text', text: 'y' }, {
        model: 'claude-sonnet-4-20251022',
        tokenUsage: { input: 1_000, output: 500, cacheRead: 0, cacheCreate: 0 },
      }),
    ];
    const c = deriveMainAgentCounters(sess(), spans);
    expect(c.main.spans).toBe(2);
    expect(c.main.tokens).toBe(1_500);
    expect(c.main.cost).toBeGreaterThan(0);
  });
});

describe('formatTokens (unchanged)', () => {
  it('renders sub-1000 verbatim', () => {
    expect(formatTokens(0)).toBe('0');
    expect(formatTokens(999)).toBe('999');
  });
  it('renders <10k with one decimal', () => {
    expect(formatTokens(1_200)).toBe('1.2k');
  });
  it('renders 10k+ rounded', () => {
    expect(formatTokens(124_000)).toBe('124k');
  });
  it('renders millions', () => {
    expect(formatTokens(1_500_000)).toBe('1.5m');
  });
});
