/**
 * Tauri IPC mock for session-agent-detail e2e.
 *
 * Bootstraps a single live session with three sub-agents (one DONE, one
 * ACTIVE, one STUCK) plus file_edit / file_write / bash file-op spans so
 * AgentDetail's rollup, cards, FilesTouchedPanel, and ActivityMiniStrip
 * all have content to render.
 *
 * Plain JS so Playwright `addInitScript({ path })` can inject pre-app.
 */
(function () {
  var realNow = Date.now();
  // Pin Date.now so STUCK detection is deterministic across the session.
  // Stuck threshold = 60s; we want sub-3 to look stuck at the wall-clock
  // the page renders against.
  var now = realNow;
  Date.now = function () { return now; };

  var parentId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  var childActiveId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  var childDoneId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  var childStuckId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

  var sessions = [
    {
      id: parentId,
      source: 'claude-code',
      cwd: '/Users/dev/code/auth-rewrite',
      gitBranch: 'feat/oauth-v2',
      startedAt: now - 12 * 60000,
      lastActivityAt: now - 2000,
      spanCount: 18,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/auth/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var spanCounter = 0;
  function sid(prefix) {
    spanCounter += 1;
    return 'span-' + prefix + '-' + String(spanCounter).padStart(4, '0');
  }

  // Dispatch span ids — used by sub-agent attribution + return spans.
  var dispatchActiveId = sid('disp');
  var dispatchDoneId = sid('disp');
  var dispatchStuckId = sid('disp');

  var spans = [
    // Parent user message (drives Title derivation).
    { id: sid('p'), sessionId: parentId, timestamp: now - 12 * 60000, isSidechain: false,
      action: { kind: 'user_message', text: 'Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation.', isMeta: false }, raw: {} },
    { id: sid('p'), sessionId: parentId, timestamp: now - 12 * 60000 + 4000, isSidechain: false,
      action: { kind: 'assistant_text', text: "I'll dispatch sub-agents to scope, implement, and test." }, raw: {} },

    // ── Sub-agent #1: DONE (test author).
    { id: dispatchDoneId, sessionId: parentId, timestamp: now - 10 * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'qa', childSessionId: childDoneId,
        prompt: 'Author Playwright e2e for the OAuth callback round-trip.' }, raw: {} },
    { id: sid('cd'), sessionId: childDoneId, timestamp: now - 10 * 60000 + 1000, isSidechain: true,
      action: { kind: 'user_message', text: 'Write Playwright e2e for OAuth callback', isMeta: false }, raw: {} },
    { id: sid('cd'), sessionId: childDoneId, timestamp: now - 10 * 60000 + 2000, isSidechain: true, durationMs: 18,
      action: { kind: 'file_write', filePath: '/Users/dev/code/auth-rewrite/tests/oauth.spec.ts', bytesWritten: 2148 }, raw: {} },
    { id: sid('cd'), sessionId: childDoneId, timestamp: now - 10 * 60000 + 3500, isSidechain: true, durationMs: 220,
      action: { kind: 'bash', command: 'bun test tests/oauth.spec.ts', exitCode: 0, stdout: '12 passed\n', stderr: '', timedOut: false }, raw: {} },
    { id: sid('p'), sessionId: parentId, timestamp: now - 9 * 60000, isSidechain: false,
      action: { kind: 'subagent_return', parentSpanId: dispatchDoneId, ok: true,
        resultPreview: 'OAuth e2e green — 12 cases, 0 flakes.' }, raw: {} },

    // ── Sub-agent #2: ACTIVE (recent activity).
    { id: dispatchActiveId, sessionId: parentId, timestamp: now - 6 * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', childSessionId: childActiveId,
        prompt: 'Implement PKCE code-verifier generation and token-exchange flow.' }, raw: {} },
    { id: sid('ca'), sessionId: childActiveId, timestamp: now - 6 * 60000 + 500, isSidechain: true,
      action: { kind: 'user_message', text: 'Implement PKCE code-verifier and token exchange.', isMeta: false }, raw: {} },
    { id: sid('ca'), sessionId: childActiveId, timestamp: now - 5 * 60000, isSidechain: true, durationMs: 24,
      action: { kind: 'file_edit', filePath: '/Users/dev/code/auth-rewrite/src/oauth/pkce.ts',
        oldString: 'TODO', newString: 'export function codeVerifier()…', replaceAll: false }, raw: {} },
    { id: sid('ca'), sessionId: childActiveId, timestamp: now - 4 * 60000, isSidechain: true, durationMs: 12,
      action: { kind: 'file_write', filePath: '/Users/dev/code/auth-rewrite/src/oauth/exchange.ts', bytesWritten: 1842 }, raw: {} },
    { id: sid('ca'), sessionId: childActiveId, timestamp: now - 30000, isSidechain: true, durationMs: 80,
      action: { kind: 'bash', command: 'mkdir -p src/oauth/dist', exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {} },
    { id: sid('ca'), sessionId: childActiveId, timestamp: now - 8000, isSidechain: true,
      action: { kind: 'assistant_text', text: 'Token exchange wired; verifying signature.' }, raw: {} },

    // ── Sub-agent #3: STUCK (no activity > 60s; parent still live).
    { id: dispatchStuckId, sessionId: parentId, timestamp: now - 8 * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', childSessionId: childStuckId,
        prompt: 'Audit the legacy refresh-token rotation for replay-attack windows.' }, raw: {} },
    { id: sid('cs'), sessionId: childStuckId, timestamp: now - 8 * 60000 + 1000, isSidechain: true,
      action: { kind: 'user_message', text: 'Audit refresh-token rotation', isMeta: false }, raw: {} },
    { id: sid('cs'), sessionId: childStuckId, timestamp: now - 7 * 60000, isSidechain: true, durationMs: 65,
      action: { kind: 'file_read', filePath: '/Users/dev/code/auth-rewrite/legacy/refresh.ts',
        offset: 1, limit: 200, bytesReturned: 4128 }, raw: {} },
    // Last activity > 60s ago → STUCK.
    { id: sid('cs'), sessionId: childStuckId, timestamp: now - 5 * 60000, isSidechain: true,
      action: { kind: 'assistant_thinking',
        text: 'Tracing the rotation window — the legacy code allows token replay within 30s of refresh.' }, raw: {} },

    // Extra parent file ops to populate FilesTouchedPanel beyond sub-agents.
    { id: sid('p'), sessionId: parentId, timestamp: now - 2 * 60000, isSidechain: false, durationMs: 11,
      action: { kind: 'file_edit', filePath: '/Users/dev/code/auth-rewrite/README.md',
        oldString: 'TODO oauth', newString: '## OAuth 2.1', replaceAll: false }, raw: {} },
    { id: sid('p'), sessionId: parentId, timestamp: now - 60000, isSidechain: false, durationMs: 90,
      action: { kind: 'bash', command: 'touch CHANGELOG.md', exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {} },
  ];

  var spansBySession = {};
  spansBySession[parentId] = spans;

  window.__MOCK_FIXTURE__ = { now: now, sessions: sessions, spansBySession: spansBySession };
  window.__MOCK_FIXTURE_IDS__ = {
    parent: parentId, childActive: childActiveId, childDone: childDoneId, childStuck: childStuckId,
  };

  var listeners = new Map();
  var nextId = 1;
  var handlers = new Map();
  window.__MOCK_EMIT__ = function (event, payload) {
    var set = listeners.get(event);
    if (!set) return;
    set.forEach(function (cb) { cb({ event: event, id: 0, payload: payload }); });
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
        // Reveal-in-Finder is best-effort; pretend the plugin isn't wired
        // so the panel exercises its clipboard fallback path.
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
