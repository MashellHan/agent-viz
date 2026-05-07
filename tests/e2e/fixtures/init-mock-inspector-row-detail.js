/**
 * inspector-row-detail e2e fixture.
 *
 * Builds a single parent session with a rich span palette covering the
 * kinds the spec calls out for AC17 evidence:
 *   BASH, FILE_READ, FILE_EDIT, SUBAGENT_DISPATCH, MCP_TOOL_CALL,
 *   TOOL_OTHER (with empty toolName → kv branch), GREP, USER_MESSAGE
 *   (regression guard — green tint), THINKING, plus a dispatch we route
 *   through the no-child empty state for AC15.
 *
 * Plain JS so Playwright `addInitScript({ path })` injects pre-app.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var parentId = 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa';
  var workspace = '/Users/mengxionghan/workspace/agent-viz';
  var sessions = [
    {
      id: parentId,
      source: 'claude-code',
      cwd: workspace,
      gitBranch: 'main',
      startedAt: now - 6 * 60000,
      lastActivityAt: now - 4000,
      spanCount: 12,
      unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/agent-viz/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var counter = 0;
  function sid(p) { counter += 1; return 'span-' + p + '-' + String(counter).padStart(4, '0'); }

  var t = now - 6 * 60000;
  function nextTs(deltaMs) { t += deltaMs; return t; }

  var promptText = 'Make the inspector show the full action — file paths, commands, args.';

  var spans = [
    // USER prompt (regression guard — should remain green-tinted, full text)
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(0), isSidechain: false,
      action: { kind: 'user_message', text: promptText, isMeta: false }, raw: {} },

    // Assistant thinking (regression guard — pre <pre> rendering unchanged)
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(2000), isSidechain: false,
      action: { kind: 'assistant_thinking', text: 'I should grep, read, edit, then test.' }, raw: {} },

    // BASH — AC1: command rendered verbatim, mono
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(2000), isSidechain: false, durationMs: 612,
      action: { kind: 'bash', command: 'bun run typecheck && bun test',
        exitCode: 0, stdout: 'all good\n', stderr: '', timedOut: false }, raw: {} },

    // FILE_READ — AC3 (cwd strip) + AC4 (offset/limit)
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(1500), isSidechain: false, durationMs: 18,
      action: { kind: 'file_read',
        filePath: workspace + '/src/inspector/AgentConversationBody.tsx',
        offset: 100, limit: 50, bytesReturned: 4321 }, raw: {} },

    // FILE_EDIT — AC3 + replaceAll metaLine
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(1200), isSidechain: false, durationMs: 84,
      action: { kind: 'file_edit',
        filePath: workspace + '/src/inspector/AgentConversationBody.tsx',
        oldString: 'summarizeSpan(span)', newString: 'formatRowPreview(span)',
        replaceAll: true }, raw: {} },

    // GREP — pattern + path
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(900), isSidechain: false, durationMs: 22,
      action: { kind: 'grep', pattern: 'formatRowPreview',
        path: workspace + '/src', outputMode: 'files_with_matches' }, raw: {} },

    // SUBAGENT_DISPATCH (with agentType + prompt) — AC6
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(1100), isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev',
        childSessionId: 'bbbbbbbb-2222-2222-2222-bbbbbbbbbbbb',
        prompt: 'Refactor the inspector row formatter to be per-kind.' }, raw: {} },

    // MCP_TOOL_CALL — server.tool with args
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(700), isSidechain: false, durationMs: 142,
      action: { kind: 'mcp_tool_call', server: 'context7', tool: 'search',
        args: { q: 'react 19 use hook' }, ok: true }, raw: {} },

    // TOOL_OTHER with empty toolName → kv branch (AC7) — must NEVER render "tool"
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(800), isSidechain: false,
      action: { kind: 'tool_other', toolName: '', input: { command: 'ls -la' } }, raw: {} },

    // TOOL_OTHER with toolName (AC8)
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(600), isSidechain: false,
      action: { kind: 'tool_other', toolName: 'WebSearch', input: { query: 'tauri 2 webview ipc' } }, raw: {} },

    // FILE_WRITE with bytes
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(500), isSidechain: false, durationMs: 9,
      action: { kind: 'file_write',
        filePath: workspace + '/docs/features/inspector-row-detail/04-qa-report.md',
        bytesWritten: 8432 }, raw: {} },

    // Recent BASH so live-tail looks alive
    { id: sid('p'), sessionId: parentId, timestamp: nextTs(400), isSidechain: false, durationMs: 14,
      action: { kind: 'bash', command: 'ls -la', exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {} },
  ];

  // Child session — empty (no spans), so SUBAGENT_DISPATCH navigation would
  // hit the `no-child` empty-state branch (AC15 scope is just the formatter
  // pass-through — verified directly by the dispatch row in the parent
  // transcript above).

  var spansBySession = {};
  spansBySession[parentId] = spans;
  spansBySession['bbbbbbbb-2222-2222-2222-bbbbbbbbbbbb'] = [];

  window.__MOCK_FIXTURE__ = { now: now, sessions: sessions, spansBySession: spansBySession };
  window.__MOCK_FIXTURE_IDS__ = { parent: parentId, prompt: promptText };

  var listeners = new Map();
  var nextId = 1;
  var handlers = new Map();
  window.__MOCK_EMIT__ = function (event, payload) {
    var set = listeners.get(event);
    if (!set) return;
    set.forEach(function (cb) { cb({ event: event, id: 0, payload: payload }); });
  };

  window.__TAURI_INTERNALS__ = {
    transformCallback: function (cb) { var id = nextId++; handlers.set(id, cb); return id; },
    unregisterCallback: function (id) { handlers.delete(id); },
    invoke: function (cmd, args) {
      switch (cmd) {
        case 'list_sessions':
          return Promise.resolve(window.__MOCK_FIXTURE__.sessions);
        case 'get_session_spans': {
          var sidArg = (args && (args.sessionId || args.session_id));
          var ss = (window.__MOCK_FIXTURE__.spansBySession[sidArg] || []);
          if (args && typeof args.since === 'number') {
            return Promise.resolve(ss.filter(function (s) { return s.timestamp >= args.since; }));
          }
          return Promise.resolve(ss);
        }
        case 'get_recent_spans': {
          var out = {};
          var sids = Object.keys(window.__MOCK_FIXTURE__.spansBySession);
          for (var i = 0; i < sids.length; i++) out[sids[i]] = window.__MOCK_FIXTURE__.spansBySession[sids[i]];
          return Promise.resolve(out);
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
        case 'plugin:opener|reveal_item_in_dir':
          return Promise.reject(new Error('plugin not registered in mock'));
        default:
          return Promise.resolve(undefined);
      }
    },
    convertFileSrc: function (p) { return p; },
    metadata: { plugins: {} },
  };
})();
