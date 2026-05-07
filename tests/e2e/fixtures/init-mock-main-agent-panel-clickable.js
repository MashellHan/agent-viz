/**
 * Tauri IPC mock for main-agent-panel-clickable QA.
 *
 * Mixed fixture: 1 ACTIVE sub-agent (recent activity, parent live) + 7 STUCK
 * sub-agents (parent live, no return, lastTs > 60s). Lets us verify both
 *   - B1: clicking the MAIN AGENT panel body selects main agent
 *   - B2: Active tab default shows the 1 active card; Failed tab shows the
 *         7 stuck cards (merged); All shows 8; Done shows 0.
 *
 * Plain JS so Playwright `addInitScript({ path })` injects pre-app.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var parentId = 'aaaaaaaa-2222-2222-2222-aaaaaaaaaaaa';
  var sessions = [
    {
      id: parentId,
      source: 'claude-code',
      cwd: '/Users/dev/work/agent-viz-qa',
      gitBranch: 'main',
      startedAt: now - 8 * 60000,
      lastActivityAt: now - 4000,
      spanCount: 32,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/qa/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var promptText = 'QA fixture: verify main-agent panel click + sub-agent tabs';
  var spanCounter = 0;
  function sid(prefix) {
    spanCounter += 1;
    return 'span-' + prefix + '-' + String(spanCounter).padStart(4, '0');
  }

  var spans = [
    { id: sid('p'), sessionId: parentId, timestamp: now - 8 * 60000, isSidechain: false,
      action: { kind: 'user_message', text: promptText, isMeta: false }, raw: {} },
    { id: sid('p'), sessionId: parentId, timestamp: now - 8 * 60000 + 2000, isSidechain: false,
      action: { kind: 'assistant_text', text: 'Dispatching parallel research agents.' }, raw: {} },
  ];

  // 1 ACTIVE sub-agent — recent child activity (< 60s ago) keeps it 'active'.
  var activeId = 'cccccccc-aaaa-aaaa-aaaa-cccccccccccc';
  spans.push({
    id: sid('disp'), sessionId: parentId,
    timestamp: now - 4 * 60000, isSidechain: false,
    action: { kind: 'subagent_dispatch', agentType: 'research-agent',
      childSessionId: activeId, prompt: 'Active research dispatch' }, raw: {},
  });
  spans.push({
    id: sid('act'), sessionId: activeId,
    timestamp: now - 4 * 60000 + 500, isSidechain: true,
    action: { kind: 'user_message', text: 'Active research dispatch', isMeta: false }, raw: {},
  });
  spans.push({
    id: sid('act'), sessionId: activeId,
    timestamp: now - 5000, // recent — keeps active
    isSidechain: true, durationMs: 22,
    action: { kind: 'file_read', filePath: '/Users/dev/work/active-notes.md',
      offset: 1, limit: 200, bytesReturned: 1842 }, raw: {},
  });

  // 7 STUCK sub-agents — last activity > 60s ago, no return event.
  var topics = ['t1','t2','t3','t4','t5','t6','t7'];
  for (var i = 0; i < topics.length; i++) {
    var childId = 'cccccccc-' + String(i).padStart(4, '0') + '-bbbb-bbbb-bbbbbbbbbbbb';
    spans.push({
      id: sid('disp'), sessionId: parentId,
      timestamp: now - (7 - i * 0.1) * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'research-agent',
        childSessionId: childId, prompt: 'Stuck research: ' + topics[i] }, raw: {},
    });
    spans.push({
      id: sid('s' + i), sessionId: childId,
      timestamp: now - (7 - i * 0.1) * 60000 + 500, isSidechain: true,
      action: { kind: 'user_message', text: 'Stuck research: ' + topics[i], isMeta: false }, raw: {},
    });
    spans.push({
      id: sid('s' + i), sessionId: childId,
      timestamp: now - 90 * 1000 - i * 500, isSidechain: true, durationMs: 32,
      action: { kind: 'file_read', filePath: '/Users/dev/notes/' + topics[i] + '.md',
        offset: 1, limit: 200, bytesReturned: 1234 }, raw: {},
    });
  }

  // Recent parent action so MainAgentStrip / CurrentActionBlock has content.
  spans.push({
    id: sid('p'), sessionId: parentId, timestamp: now - 4000, isSidechain: false, durationMs: 14,
    action: { kind: 'bash', command: 'ls -la docs/', exitCode: 0, stdout: 'total 12\n', stderr: '', timedOut: false }, raw: {},
  });

  var spansBySession = {};
  spansBySession[parentId] = spans;

  window.__MOCK_FIXTURE__ = { now: now, sessions: sessions, spansBySession: spansBySession };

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
          for (var k = 0; k < sids.length; k++) out[sids[k]] = window.__MOCK_FIXTURE__.spansBySession[sids[k]];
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
