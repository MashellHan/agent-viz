/**
 * Tauri IPC mock for agent-overview-island e2e (Pass C).
 *
 * Two sessions:
 *   - "constellation" parent with 3 sub-agents (active/done/stuck)
 *   - "cluster" parent with 12 sub-agents (mix of statuses)
 *
 * Plain JS so Playwright `addInitScript({ path })` can inject pre-app.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var p1 = '11111111-1111-1111-1111-111111111111';
  var p2 = '22222222-2222-2222-2222-222222222222';

  function mkChildId(p, i) { return p + '-c' + String(i).padStart(2, '0'); }

  var spanCounter = 0;
  function sid(prefix) {
    spanCounter += 1;
    return 'span-' + prefix + '-' + String(spanCounter).padStart(4, '0');
  }

  // Session 1 — Constellation
  var p1Spans = [
    { id: sid('p'), sessionId: p1, timestamp: now - 12 * 60000, isSidechain: false,
      action: { kind: 'user_message', text: 'Implement OAuth2 token refresh end-to-end.', isMeta: false }, raw: {} },
    { id: sid('p'), sessionId: p1, timestamp: now - 100, isSidechain: false,
      action: { kind: 'file_edit', filePath: '/src/auth/token.ts', oldString: 'a', newString: 'b', replaceAll: false }, raw: {} },
  ];
  for (var i = 0; i < 3; i++) {
    var dispatchId = sid('disp');
    var childSid = mkChildId(p1, i);
    p1Spans.push({
      id: dispatchId, sessionId: p1, timestamp: now - 8 * 60000 + i * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: ['dev','qa','docs'][i], childSessionId: childSid,
        prompt: ['Implement PKCE flow', 'Author callback e2e', 'Update README'][i] }, raw: {},
    });
    var status = ['active','done','stuck'][i];
    p1Spans.push({
      id: sid('c'), sessionId: childSid, timestamp: now - (status === 'active' ? 2000 : status === 'done' ? 60000 : 90000),
      isSidechain: true,
      action: { kind: 'file_edit', filePath: '/src/oauth/pkce-' + i + '.ts', oldString: 'a', newString: 'b', replaceAll: false },
      durationMs: status === 'active' ? undefined : 24, raw: {},
    });
    if (status === 'done') {
      p1Spans.push({
        id: sid('p'), sessionId: p1, timestamp: now - 50000, isSidechain: false,
        action: { kind: 'subagent_return', parentSpanId: dispatchId, ok: true, resultPreview: 'OK' }, raw: {},
      });
    }
  }

  // Session 2 — Cluster (12 sub-agents)
  var p2Spans = [
    { id: sid('p'), sessionId: p2, timestamp: now - 30 * 60000, isSidechain: false,
      action: { kind: 'user_message', text: 'Massive parallel refactor across modules.', isMeta: false }, raw: {} },
  ];
  for (var j = 0; j < 12; j++) {
    var did = sid('disp');
    var csid = mkChildId(p2, j);
    p2Spans.push({
      id: did, sessionId: p2, timestamp: now - 25 * 60000 + j * 30000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'dev', childSessionId: csid,
        prompt: 'Refactor module ' + j }, raw: {},
    });
    var st = j % 3 === 0 ? 'active' : j % 3 === 1 ? 'done' : 'idle';
    p2Spans.push({
      id: sid('c'), sessionId: csid, timestamp: now - (st === 'active' ? 5000 : 30000),
      isSidechain: true,
      action: { kind: 'file_edit', filePath: '/src/mod-' + j + '/index.ts', oldString: 'a', newString: 'b', replaceAll: false },
      durationMs: st === 'active' ? undefined : 24, raw: {},
    });
  }

  var sessions = [
    { id: p1, source: 'claude-code', cwd: '/Users/dev/oauth', gitBranch: 'feat/oauth',
      startedAt: now - 12 * 60000, lastActivityAt: now - 100, spanCount: p1Spans.length,
      unparsedCount: 0, filePath: '/x.jsonl', jsonlVersion: '2.1.89' },
    { id: p2, source: 'claude-code', cwd: '/Users/dev/refactor', gitBranch: 'feat/refactor',
      startedAt: now - 30 * 60000, lastActivityAt: now - 5000, spanCount: p2Spans.length,
      unparsedCount: 0, filePath: '/y.jsonl', jsonlVersion: '2.1.89' },
  ];

  var spansBySession = {};
  spansBySession[p1] = p1Spans;
  spansBySession[p2] = p2Spans;

  window.__MOCK_FIXTURE__ = { now: now, sessions: sessions, spansBySession: spansBySession };
  window.__MOCK_FIXTURE_IDS__ = { constellation: p1, cluster: p2 };

  var listeners = new Map();
  var nextId = 1;
  var handlers = new Map();
  window.__MOCK_EMIT__ = function (event, payload) {
    var set = listeners.get(event);
    if (!set) return;
    set.forEach(function (cb) { cb({ event: event, id: 0, payload: payload }); });
  };

  window.__TAURI_INTERNALS__ = {
    transformCallback: function (cb) {
      var id = nextId++; handlers.set(id, cb); return id;
    },
    unregisterCallback: function (id) { handlers.delete(id); },
    invoke: function (cmd, args) {
      switch (cmd) {
        case 'list_sessions':
          return Promise.resolve(window.__MOCK_FIXTURE__.sessions);
        case 'get_session_spans': {
          var sidArg = (args && (args.sessionId || args.session_id));
          return Promise.resolve(window.__MOCK_FIXTURE__.spansBySession[sidArg] || []);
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
        default:
          return Promise.resolve(undefined);
      }
    },
    convertFileSrc: function (p) { return p; },
    metadata: { plugins: {} },
  };
})();
