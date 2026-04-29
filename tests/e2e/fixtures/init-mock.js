/**
 * Self-contained Tauri IPC mock injected via Playwright `addInitScript`.
 * Sets `window.__TAURI_INTERNALS__` BEFORE app code runs, and exposes
 * `window.__MOCK_FIXTURE__`, `window.__MOCK_EMIT__`, and a few helpers
 * the spec uses to drive runtime updates.
 *
 * Keep this in plain JS so Playwright can inject it as a path; no bundler.
 */
(function () {
  var now = Date.now();
  var liveId = '11111111-1111-1111-1111-111111111111';
  var idleId = '22222222-2222-2222-2222-222222222222';
  var endedId = '33333333-3333-3333-3333-333333333333';
  var unparsedId = '44444444-4444-4444-4444-444444444444';
  var emptyId = '55555555-5555-5555-5555-555555555555';

  var sessions = [
    {
      id: liveId, source: 'claude-code',
      cwd: '/Users/dev/code/jq-rewrite', gitBranch: 'feat/jq-v2',
      startedAt: now - 5 * 60000, lastActivityAt: now - 3000,
      spanCount: 19, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/jq-rewrite/' + liveId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: idleId, source: 'claude-code',
      cwd: '/Users/dev/scratch/pdf-tools', gitBranch: 'trunk',
      startedAt: now - 60 * 60000, lastActivityAt: now - 12 * 60000,
      spanCount: 4, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/pdf-tools/' + idleId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: endedId, source: 'claude-code',
      cwd: '/Users/dev/notes/doc-cleanup', gitBranch: 'main',
      startedAt: now - 3 * 86400000, lastActivityAt: now - 2 * 86400000,
      spanCount: 2, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/notes/' + endedId + '.jsonl',
      jsonlVersion: '2.1.76',
    },
    {
      id: unparsedId, source: 'claude-code',
      cwd: '/Users/dev/work/legacy-app',
      startedAt: now - 30 * 60000, lastActivityAt: now - 25 * 60000,
      spanCount: 3, unparsedCount: 4,
      filePath: '/Users/dev/.claude/projects/legacy/' + unparsedId + '.jsonl',
      jsonlVersion: '3.0.0-alpha',
    },
    {
      id: emptyId, source: 'claude-code',
      cwd: '/Users/dev/work/brand-new',
      startedAt: now - 1000, lastActivityAt: now - 1000,
      spanCount: 0, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/brand-new/' + emptyId + '.jsonl',
    },
  ];

  var counter = 0;
  function sid(s) { counter += 1; return 'span-' + s.slice(0, 4) + '-' + String(counter).padStart(4, '0'); }

  var liveBase = now - 30000;
  var liveSpans = [
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase, isSidechain: false,
      action: { kind: 'user_message', text: 'Refactor the jq lexer to be allocation-free, please.', isMeta: false }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 3000, isSidechain: false, durationMs: 1240,
      action: { kind: 'assistant_text', text: "I'll start by reading the existing lexer to understand the allocation patterns, then plan a zero-copy approach." }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 4000, isSidechain: false,
      action: { kind: 'assistant_thinking', text: ('Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. ').repeat(8) }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 5000, isSidechain: false, durationMs: 38,
      action: { kind: 'file_read', filePath: '/Users/dev/code/jq-rewrite/src/lexer.rs', offset: 1, limit: 400, bytesReturned: 3247 }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 6000, isSidechain: false, durationMs: 180,
      action: { kind: 'bash', command: 'cargo test --lib lexer::', exitCode: 0, stdout: '47 tests passed\n', stderr: '', timedOut: false }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 7000, isSidechain: false, durationMs: 12,
      action: { kind: 'skill_invoke', skillName: 'superpowers:tdd', args: { phase: 'red', target: 'lexer::tokenize' } }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 8000, isSidechain: false, durationMs: 245,
      action: { kind: 'mcp_tool_call', server: 'linear-mcp', tool: 'createIssue', args: { title: 'lexer perf', team: 'MAI' }, result: { id: 'MAI-2231', url: 'https://linear.app/mai/issue/MAI-2231' }, ok: true }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 9000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', prompt: 'Implement zero-copy lexer for jq using &str slices and document the lifetime story.' }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 9500, isSidechain: true,
      action: { kind: 'assistant_text', text: 'Subagent: starting on the zero-copy plan…' }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 10500, isSidechain: false,
      action: { kind: 'subagent_return', parentSpanId: 'span-1111-0008', ok: true, resultPreview: 'Implementation complete. 12 files changed, all tests green.' }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 11000, isSidechain: false, durationMs: 22,
      action: { kind: 'file_edit', filePath: '/Users/dev/code/jq-rewrite/src/lexer.rs', oldString: 'String::from(slice)', newString: '&source[start..end]', replaceAll: false }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 11500, isSidechain: false, durationMs: 8,
      action: { kind: 'file_write', filePath: '/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs', bytesWritten: 3486 }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 12000, isSidechain: false,
      action: { kind: 'todo_update', todos: [
        { content: 'Plan zero-copy approach', status: 'completed', activeForm: 'Planning zero-copy approach' },
        { content: 'Refactor lexer', status: 'in_progress', activeForm: 'Refactoring lexer' },
        { content: 'Update tests', status: 'pending', activeForm: 'Updating tests' },
      ] }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 13000, isSidechain: false, durationMs: 412,
      action: { kind: 'web_fetch', url: 'https://jqlang.org/manual', ok: true }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 13500, isSidechain: false, durationMs: 14,
      action: { kind: 'grep', pattern: 'alloc', path: 'src/', matchCount: 47 }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 14000, isSidechain: false, durationMs: 9,
      action: { kind: 'glob', pattern: '**/*.rs', matchCount: 238 }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 14500, isSidechain: false,
      action: { kind: 'web_search', query: 'rust zero copy lexer', resultCount: 10 }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 15000, isSidechain: false,
      action: { kind: 'hook_fired', hookEvent: 'PreToolUse', payload: { tool: 'Bash', cwd: '/Users/dev/code/jq-rewrite' } }, raw: {} },
    { id: sid(liveId), sessionId: liveId, timestamp: liveBase + 15500, isSidechain: false, durationMs: 30,
      action: { kind: 'tool_other', toolName: 'custom-linter', input: { file: 'lexer.rs' }, output: { warnings: 0 }, ok: true }, raw: {} },
  ];

  var idleSpans = [
    { id: sid(idleId), sessionId: idleId, timestamp: now - 12*60000 - 4000, isSidechain: false,
      action: { kind: 'user_message', text: 'Build a tiny PDF page-counter CLI.', isMeta: false }, raw: {} },
    { id: sid(idleId), sessionId: idleId, timestamp: now - 12*60000 - 3000, isSidechain: false,
      action: { kind: 'assistant_text', text: 'On it — let me scaffold a quick Rust binary.' }, raw: {} },
    { id: sid(idleId), sessionId: idleId, timestamp: now - 12*60000 - 1000, isSidechain: false, durationMs: 240,
      action: { kind: 'bash', command: 'cargo new pdf-counter --bin', exitCode: 0, stdout: '     Created binary (application) `pdf-counter` package\n', timedOut: false }, raw: {} },
    { id: sid(idleId), sessionId: idleId, timestamp: now - 12*60000, isSidechain: false,
      action: { kind: 'assistant_text', text: 'Scaffold complete.' }, raw: {} },
  ];

  var endedSpans = [
    { id: sid(endedId), sessionId: endedId, timestamp: now - 2*86400000 - 60000, isSidechain: false,
      action: { kind: 'user_message', text: 'Clean up the docs folder.', isMeta: false }, raw: {} },
    { id: sid(endedId), sessionId: endedId, timestamp: now - 2*86400000, isSidechain: false,
      action: { kind: 'assistant_text', text: 'Done — moved 12 files into archive/.' }, raw: {} },
  ];

  var unparsedSpans = [
    { id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25*60000, isSidechain: false,
      action: { kind: 'user_message', text: 'Look at this file.', isMeta: false }, raw: {} },
    { id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25*60000 + 1000, isSidechain: false,
      action: { kind: 'unknown', reason: "unrecognized type 'v3-msg'", rawType: 'v3-msg' }, raw: { type: 'v3-msg' } },
    { id: sid(unparsedId), sessionId: unparsedId, timestamp: now - 25*60000 + 2000, isSidechain: false,
      action: { kind: 'unknown', reason: "unrecognized type 'v3-frame'", rawType: 'v3-frame' }, raw: { type: 'v3-frame' } },
  ];

  var spansBySession = {};
  spansBySession[liveId] = liveSpans;
  spansBySession[idleId] = idleSpans;
  spansBySession[endedId] = endedSpans;
  spansBySession[unparsedId] = unparsedSpans;
  spansBySession[emptyId] = [];

  window.__MOCK_FIXTURE__ = { now: now, sessions: sessions, spansBySession: spansBySession };
  window.__MOCK_FIXTURE_IDS__ = { live: liveId, idle: idleId, ended: endedId, unparsed: unparsedId, empty: emptyId };

  var listeners = new Map();
  var nextId = 1;
  var handlers = new Map();
  window.__MOCK_EMIT__ = function (event, payload) {
    var set = listeners.get(event);
    if (!set) return;
    set.forEach(function (cb) { cb({ event: event, id: 0, payload: payload }); });
  };
  window.__MOCK_SET_SESSIONS__ = function (next) {
    window.__MOCK_FIXTURE__.sessions = next;
    window.__MOCK_EMIT__('session-list-changed', null);
  };

  window.__TAURI_INTERNALS__ = {
    transformCallback: function (cb, _once) {
      var id = nextId++;
      handlers.set(id, cb);
      return id;
    },
    unregisterCallback: function (id) { handlers.delete(id); },
    invoke: function (cmd, args) {
      switch (cmd) {
        case 'list_sessions':
          return Promise.resolve(window.__MOCK_FIXTURE__.sessions);
        case 'get_session_spans': {
          var sidArg = (args && (args.sessionId || args.session_id));
          var spans = (window.__MOCK_FIXTURE__.spansBySession[sidArg] || []);
          if (args && typeof args.since === 'number') {
            return Promise.resolve(spans.filter(function (s) { return s.timestamp >= args.since; }));
          }
          return Promise.resolve(spans);
        }
        case 'get_session_tail': {
          var sidT = (args && (args.sessionId || args.session_id));
          var spansT = (window.__MOCK_FIXTURE__.spansBySession[sidT] || []);
          var maxSpansT = (args && (args.maxSpans || args.max_spans)) || 500;
          var tailT = spansT.slice(Math.max(0, spansT.length - maxSpansT));
          return Promise.resolve({
            spans: tailT,
            bytesRead: Math.min(256*1024, JSON.stringify(tailT).length),
            fileSize: JSON.stringify(spansT).length,
            trimmedPartialHead: false,
          });
        }
        case 'rescan': {
          var n = window.__MOCK_FIXTURE__.sessions.length;
          return Promise.resolve([n, n]);
        }
        case 'plugin:event|listen': {
          var ev = args.event;
          var hid = args.handler;
          if (!listeners.has(ev)) listeners.set(ev, new Set());
          var cb = handlers.get(hid);
          if (cb) listeners.get(ev).add(cb);
          return Promise.resolve(hid);
        }
        case 'plugin:event|unlisten':
          listeners.clear();
          return Promise.resolve();
        default:
          console.warn('[mock] unhandled tauri command', cmd, args);
          return Promise.resolve(undefined);
      }
    },
    convertFileSrc: function (p) { return p; },
    metadata: { plugins: {} },
  };
})();
