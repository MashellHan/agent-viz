#!/usr/bin/env bun
/**
 * scripts/synthesize-corpus.ts — deterministic in-memory test fixture
 * generator for the perf-monitoring Layer-3 benches.
 *
 * Spec § 5 AC14 (revised iter-2): a 50-session × 200-span deterministic
 * fixture that the cold-start, mode-switch, and session-switch benches
 * all share. Reproducibility is the whole point — same seed → byte-equal
 * output → stable budgets across CI runs and local dev.
 *
 * Usage:
 *   import { synthesizeCorpus } from '../../scripts/synthesize-corpus';
 *   const { sessions, spansBySession } = synthesizeCorpus();
 *
 * CLI mode (writes JSON to stdout for inspection / golden snapshotting):
 *   bun run scripts/synthesize-corpus.ts > /tmp/corpus.json
 */
import type { Session, Span, AgentAction } from '../src/types/agent';

export interface SynthCorpus {
  sessions: Session[];
  /** Map from session.id → its span list, sorted by timestamp ascending. */
  spansBySession: Map<string, Span[]>;
}

export interface SynthOptions {
  /** Number of sessions to generate. Default 50. */
  sessionCount?: number;
  /** Spans per session. Default 200. */
  spansPerSession?: number;
  /** Deterministic RNG seed. Default 0xC0FFEE (a fixed integer). */
  seed?: number;
  /** Anchor wall-clock for `lastActivityAt` etc. Default 1_700_000_000_000. */
  nowMs?: number;
  /**
   * Per-session offset between consecutive sessions' `lastActivityAt`, in
   * ms. Default 60_000 (one minute). Lower this when a bench needs every
   * session to land in the sidebar's "active" tab (which requires
   * lastActivityAt within 30 s of now).
   */
  activitySpacingMs?: number;
}

const DEFAULTS: Required<SynthOptions> = {
  sessionCount: 50,
  spansPerSession: 200,
  seed: 0xc0ffee,
  nowMs: 1_700_000_000_000,
  activitySpacingMs: 60_000,
};

/**
 * Mulberry32 — tiny, fast, statistically-acceptable seeded RNG. We don't
 * need cryptographic quality, just byte-stable output for a given seed.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KIND_ROTATION: AgentAction['kind'][] = [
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
  'subagent_dispatch',
  'subagent_return',
];

const PROJECT_ROOTS = [
  '/Users/dev/code/alpha',
  '/Users/dev/code/beta',
  '/Users/dev/code/gamma',
  '/Users/dev/code/delta',
  '/Users/dev/code/epsilon',
];

function makeAction(kind: AgentAction['kind'], rng: () => number, idx: number): AgentAction {
  switch (kind) {
    case 'user_message':
      return { kind, text: `user message ${idx}`, isMeta: false };
    case 'assistant_text':
      return { kind, text: `assistant reply ${idx}` };
    case 'assistant_thinking':
      return { kind, text: `thinking ${idx}` };
    case 'file_read':
      return {
        kind,
        filePath: `/src/file_${Math.floor(rng() * 100)}.ts`,
        bytesReturned: Math.floor(rng() * 4096),
      };
    case 'file_edit':
      return {
        kind,
        filePath: `/src/file_${Math.floor(rng() * 100)}.ts`,
        oldString: 'foo',
        newString: 'bar',
        replaceAll: false,
      };
    case 'file_write':
      return {
        kind,
        filePath: `/src/out_${idx}.txt`,
        bytesWritten: Math.floor(rng() * 1024),
      };
    case 'bash':
      return {
        kind,
        command: `echo step-${idx}`,
        exitCode: 0,
        timedOut: false,
      };
    case 'grep':
      return { kind, pattern: `pat_${idx}`, matchCount: Math.floor(rng() * 10) };
    case 'glob':
      return { kind, pattern: `*.ts`, matchCount: Math.floor(rng() * 20) };
    case 'todo_update':
      return {
        kind,
        todos: [
          { content: `todo ${idx}`, status: 'in_progress' },
          { content: `todo ${idx + 1}`, status: 'pending' },
        ],
      };
    case 'subagent_dispatch':
      return {
        kind,
        agentType: idx % 2 === 0 ? 'dev' : 'qa',
        prompt: `dispatch ${idx}`,
        childSessionId: `child-${idx}`,
      };
    case 'subagent_return':
      return {
        kind,
        parentSpanId: `span-${Math.max(0, idx - 1)}`,
        ok: true,
        resultPreview: `result ${idx}`,
      };
    default:
      return { kind: 'unknown', reason: 'synth', rawType: 'unknown' };
  }
}

export function synthesizeCorpus(opts: SynthOptions = {}): SynthCorpus {
  const cfg = { ...DEFAULTS, ...opts };
  const rng = mulberry32(cfg.seed);
  const sessions: Session[] = [];
  const spansBySession = new Map<string, Span[]>();

  for (let s = 0; s < cfg.sessionCount; s++) {
    const sessionId = `synth-session-${s.toString().padStart(3, '0')}`;
    const cwd = `${PROJECT_ROOTS[s % PROJECT_ROOTS.length]}/proj-${s}`;
    // Sessions are spread across ~24 hours ending at nowMs; index 0 is most
    // recent so that `lastActivityAt` desc sort is deterministic and the
    // sidebar's default-select behaviour picks a stable session.
    const lastActivityAt = cfg.nowMs - s * cfg.activitySpacingMs;
    const startedAt = lastActivityAt - cfg.spansPerSession * 1000;

    const spans: Span[] = [];
    for (let i = 0; i < cfg.spansPerSession; i++) {
      const kind = KIND_ROTATION[(s + i) % KIND_ROTATION.length];
      const ts = startedAt + i * 1000;
      spans.push({
        id: `${sessionId}-span-${i}`,
        sessionId,
        timestamp: ts,
        durationMs: 5 + Math.floor(rng() * 50),
        isSidechain: false,
        action: makeAction(kind, rng, i),
        raw: { synth: true, idx: i },
      });
    }
    spansBySession.set(sessionId, spans);

    sessions.push({
      id: sessionId,
      source: 'claude-code',
      cwd,
      gitBranch: 'main',
      startedAt,
      lastActivityAt,
      // First 5 sessions count as "live" (lastActivity within 30s window
      // when the test clock is anchored to nowMs).
      spanCount: cfg.spansPerSession,
      unparsedCount: 0,
      filePath: `/tmp/synth/${sessionId}.jsonl`,
      jsonlVersion: '1',
    });
  }

  return { sessions, spansBySession };
}

// CLI entry: dump as JSON for inspection.
// Note: import.meta.main is bun-specific; guarded so vitest test env never
// triggers it.
declare const Bun: { main?: string } | undefined;
if (typeof Bun !== 'undefined' && (import.meta as { main?: boolean }).main) {
  const { sessions, spansBySession } = synthesizeCorpus();
  const out = {
    sessionCount: sessions.length,
    spanCounts: Array.from(spansBySession.values()).map((v) => v.length),
    firstSessionId: sessions[0]?.id,
    firstSpanIds: spansBySession.get(sessions[0]?.id ?? '')?.slice(0, 3).map((s) => s.id),
  };
  console.log(JSON.stringify(out, null, 2));
}
