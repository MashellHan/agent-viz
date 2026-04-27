/**
 * Fixture sessions + spans used by the Playwright e2e suite to drive the UI
 * via mocked Tauri IPC. Covers every AgentAction variant the design table
 * lists, including LIVE/IDLE/ENDED group representatives, a partial-parse
 * banner case, sidechain spans, and an `unknown` variant.
 *
 * Time anchor: `now` is set by `mockNow()` at injection time so deriveState
 * places sessions in the right buckets deterministically.
 */

export type FixtureBundle = {
  now: number;
  sessions: any[];
  spansBySession: Record<string, any[]>;
};

export function makeFixture(now: number): FixtureBundle {
  const liveId = '11111111-1111-1111-1111-111111111111';
  const idleId = '22222222-2222-2222-2222-222222222222';
  const endedId = '33333333-3333-3333-3333-333333333333';
  const unparsedId = '44444444-4444-4444-4444-444444444444';
  const emptyId = '55555555-5555-5555-5555-555555555555';

  const sessions = [
    {
      id: liveId,
      source: 'claude-code',
      cwd: '/Users/dev/code/jq-rewrite',
      gitBranch: 'feat/jq-v2',
      startedAt: now - 5 * 60_000,
      lastActivityAt: now - 3_000, // <30s -> live
      spanCount: 19,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/jq-rewrite/' + liveId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: idleId,
      source: 'claude-code',
      cwd: '/Users/dev/scratch/pdf-tools',
      gitBranch: 'trunk',
      startedAt: now - 60 * 60_000,
      lastActivityAt: now - 12 * 60_000, // 12m -> idle
      spanCount: 4,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/pdf-tools/' + idleId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: endedId,
      source: 'claude-code',
      cwd: '/Users/dev/notes/doc-cleanup',
      gitBranch: 'main',
      startedAt: now - 3 * 24 * 60 * 60_000,
      lastActivityAt: now - 2 * 24 * 60 * 60_000, // 2 days -> ended
      spanCount: 2,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/notes/' + endedId + '.jsonl',
      jsonlVersion: '2.1.76',
    },
    {
      id: unparsedId,
      source: 'claude-code',
      cwd: '/Users/dev/work/legacy-app',
      startedAt: now - 30 * 60_000,
      lastActivityAt: now - 25 * 60_000, // idle bucket
      spanCount: 3,
      unparsedCount: 4,
      filePath: '/Users/dev/.claude/projects/legacy/' + unparsedId + '.jsonl',
      jsonlVersion: '3.0.0-alpha',
    },
    {
      id: emptyId,
      source: 'claude-code',
      cwd: '/Users/dev/work/brand-new',
      startedAt: now - 1_000,
      lastActivityAt: now - 1_000,
      spanCount: 0,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/brand-new/' + emptyId + '.jsonl',
    },
  ];

  // Helper to mint a span id
  let counter = 0;
  const sid = (sessionId: string) =>
    `span-${sessionId.slice(0, 4)}-${(++counter).toString().padStart(4, '0')}`;

  // LIVE session — kitchen sink of variants
  const liveSpans: any[] = [
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000,
      isSidechain: false,
      action: { kind: 'user_message', text: 'Refactor the jq lexer to be allocation-free, please.', isMeta: false },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 3000,
      isSidechain: false, durationMs: 1240,
      action: { kind: 'assistant_text', text: "I'll start by reading the existing lexer to understand the allocation patterns, then plan a zero-copy approach." },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 4000,
      isSidechain: false,
      action: { kind: 'assistant_thinking', text: 'Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. This would require careful lifetime tracking. Let me also consider...'.repeat(8) },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 5000,
      isSidechain: false, durationMs: 38,
      action: { kind: 'file_read', filePath: '/Users/dev/code/jq-rewrite/src/lexer.rs', offset: 1, limit: 400, bytesReturned: 3247 },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 6000,
      isSidechain: false, durationMs: 180,
      action: { kind: 'bash', command: 'cargo test --lib lexer::', exitCode: 0, stdout: '47 tests passed\n', stderr: '', timedOut: false },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 7000,
      isSidechain: false, durationMs: 12,
      action: { kind: 'skill_invoke', skillName: 'superpowers:tdd', args: { phase: 'red', target: 'lexer::tokenize' } },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 8000,
      isSidechain: false, durationMs: 245,
      action: { kind: 'mcp_tool_call', server: 'linear-mcp', tool: 'createIssue', args: { title: 'lexer perf', team: 'MAI' }, result: { id: 'MAI-2231', url: 'https://linear.app/mai/issue/MAI-2231' }, ok: true },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 9000,
      isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', prompt: 'Implement zero-copy lexer for jq using &str slices and document the lifetime story.' },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 9500,
      isSidechain: true,
      action: { kind: 'assistant_text', text: 'Subagent: starting on the zero-copy plan…' },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 10500,
      isSidechain: false,
      action: { kind: 'subagent_return', parentSpanId: 'span-1111-0008', ok: true, resultPreview: 'Implementation complete. 12 files changed, all tests green.' },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 11000,
      isSidechain: false, durationMs: 22,
      action: { kind: 'file_edit', filePath: '/Users/dev/code/jq-rewrite/src/lexer.rs', oldString: 'String::from(slice)', newString: '&source[start..end]', replaceAll: false },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 11500,
      isSidechain: false, durationMs: 8,
      action: { kind: 'file_write', filePath: '/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs', bytesWritten: 3486 },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 12000,
      isSidechain: false,
      action: { kind: 'todo_update', todos: [
        { content: 'Plan zero-copy approach', status: 'completed', activeForm: 'Planning zero-copy approach' },
        { content: 'Refactor lexer', status: 'in_progress', activeForm: 'Refactoring lexer' },
        { content: 'Update tests', status: 'pending', activeForm: 'Updating tests' },
      ] },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 13000,
      isSidechain: false, durationMs: 412,
      action: { kind: 'web_fetch', url: 'https://jqlang.org/manual', ok: true },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 13500,
      isSidechain: false, durationMs: 14,
      action: { kind: 'grep', pattern: 'alloc', path: 'src/', matchCount: 47 },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 14000,
      isSidechain: false, durationMs: 9,
      action: { kind: 'glob', pattern: '**/*.rs', matchCount: 238 },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 14500,
      isSidechain: false,
      action: { kind: 'web_search', query: 'rust zero copy lexer', resultCount: 10 },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 15000,
      isSidechain: false,
      action: { kind: 'hook_fired', hookEvent: 'PreToolUse', payload: { tool: 'Bash', cwd: '/Users/dev/code/jq-rewrite' } },
      raw: {},
    },
    {
      id: sid(liveId), sessionId: liveId, timestamp: now - 5 * 60_000 + 15500,
      isSidechain: false, durationMs: 30,
      action: { kind: 'tool_other', toolName: 'custom-linter', input: { file: 'lexer.rs' }, output: { warnings: 0 }, ok: true },
      raw: {},
    },
  ];

  const idleSpans = [
    {
      id: sid(idleId), sessionId: idleId, timestamp: now - 12 * 60_000 - 4000,
      isSidechain: false,
      action: { kind: 'user_message', text: 'Build a tiny PDF page-counter CLI.', isMeta: false },
      raw: {},
    },
    {
      id: sid(idleId), sessionId: idleId, timestamp: now - 12 * 60_000 - 3000,
      isSidechain: false,
      action: { kind: 'assistant_text', text: 'On it — let me scaffold a quick Rust binary.' },
      raw: {},
    },
    {
      id: sid(idleId), sessionId: idleId, timestamp: now - 12 * 60_000 - 1000,
      isSidechain: false, durationMs: 240,
      action: { kind: 'bash', command: 'cargo new pdf-counter --bin', exitCode: 0, stdout: '     Created binary (application) `pdf-counter` package\n', timedOut: false },
      raw: {},
    },
    {
      id: sid(idleId), sessionId: idleId, timestamp: now - 12 * 60_000,
      isSidechain: false,
      action: { kind: 'assistant_text', text: 'Scaffold complete.' },
      raw: {},
    },
  ];

  const endedSpans = [
    {
      id: sid(endedId), sessionId: endedId, timestamp: now - 2 * 24 * 60 * 60_000 - 60_000,
      isSidechain: false,
      action: { kind: 'user_message', text: 'Clean up the docs folder.', isMeta: false },
      raw: {},
    },
    {
      id: sid(endedId), sessionId: endedId, timestamp: now - 2 * 24 * 60 * 60_000,
      isSidechain: false,
      action: { kind: 'assistant_text', text: 'Done — moved 12 files into archive/.' },
      raw: {},
    },
  ];

  // Partial-parse session — synthesize an `unknown` variant span.
  const unparsedSpans = [
    {
      id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25 * 60_000,
      isSidechain: false,
      action: { kind: 'user_message', text: 'Look at this file.', isMeta: false },
      raw: {},
    },
    {
      id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25 * 60_000 + 1000,
      isSidechain: false,
      action: { kind: 'unknown', reason: "unrecognized type 'v3-msg'", rawType: 'v3-msg' },
      raw: { type: 'v3-msg', mystery: true },
    },
    {
      id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25 * 60_000 + 2000,
      isSidechain: false,
      action: { kind: 'unknown', reason: "unrecognized type 'v3-frame'", rawType: 'v3-frame' },
      raw: { type: 'v3-frame' },
    },
  ];

  return {
    now,
    sessions,
    spansBySession: {
      [liveId]: liveSpans,
      [idleId]: idleSpans,
      [endedId]: endedSpans,
      [unparsedId]: unparsedSpans,
      [emptyId]: [],
    },
  };
}

export const FIXTURE_IDS = {
  live: '11111111-1111-1111-1111-111111111111',
  idle: '22222222-2222-2222-2222-222222222222',
  ended: '33333333-3333-3333-3333-333333333333',
  unparsed: '44444444-4444-4444-4444-444444444444',
  empty: '55555555-5555-5555-5555-555555555555',
};
