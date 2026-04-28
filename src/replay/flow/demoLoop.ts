/**
 * Empty-corpus demo loop — a 30-second baked synthetic session that the
 * Flow view falls back to when a real session is empty (or when previewing
 * the visualization in isolation, e.g. from screenshot tooling).
 *
 * Nine beats showcasing the most common kinds across all 4 lanes:
 *   user → thinking → todo → file_read → grep → file_edit → bash → skill → text
 *
 * All timestamps are relative; consumers can offset by Date.now() if they
 * want a "live" feel — the rAF loop only cares about timestamp ordering.
 */
import type { AgentAction, Span } from '../../types/agent';

export const DEMO_DURATION_MS = 30_000;
export const DEMO_BEAT_COUNT = 9;

interface Beat {
  at: number;
  action: AgentAction;
}

const BEATS: Beat[] = [
  {
    at: 0,
    action: { kind: 'user_message', text: 'Refactor the api request handler', isMeta: false },
  },
  {
    at: 2_500,
    action: { kind: 'assistant_thinking', text: 'Plan: locate handler, read context, edit, verify with tests' },
  },
  {
    at: 5_000,
    action: {
      kind: 'todo_update',
      todos: [
        { content: 'Read handler source', status: 'in_progress', activeForm: 'Reading handler' },
        { content: 'Apply refactor', status: 'pending', activeForm: 'Refactoring' },
        { content: 'Run tests', status: 'pending', activeForm: 'Testing' },
      ],
    },
  },
  {
    at: 8_500,
    action: { kind: 'file_read', filePath: 'src/api/handler.ts' },
  },
  {
    at: 12_500,
    action: { kind: 'grep', pattern: 'function handleRequest', path: 'src', matchCount: 3 },
  },
  {
    at: 16_500,
    action: {
      kind: 'file_edit',
      filePath: 'src/api/handler.ts',
      replaceAll: false,
      diff: '@@ -1,3 +1,4 @@\n function handleRequest(req) {\n-  return process(req);\n+  const ctx = buildContext(req);\n+  return process(ctx);\n }',
    },
  },
  {
    at: 21_000,
    action: { kind: 'bash', command: 'bun test tests/api', timedOut: false, exitCode: 0 },
  },
  {
    at: 26_000,
    action: { kind: 'skill_invoke', skillName: 'verification-before-completion', args: {} },
  },
  {
    at: 30_000,
    action: { kind: 'assistant_text', text: 'Done — handler refactored; all 12 tests pass.' },
  },
];

if (BEATS.length !== DEMO_BEAT_COUNT) {
  throw new Error(`demoLoop BEATS length (${BEATS.length}) must equal DEMO_BEAT_COUNT (${DEMO_BEAT_COUNT})`);
}

export function buildDemoSpans(): Span[] {
  return BEATS.map((b, i) => ({
    id: `demo-${i}`,
    sessionId: 'demo',
    timestamp: b.at,
    isSidechain: false,
    action: b.action,
    raw: {},
  }));
}
