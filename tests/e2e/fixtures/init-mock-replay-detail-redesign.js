/**
 * Tauri IPC mock for replay-detail-redesign QA.
 *
 * Reproduces the canonical user case: ONE prompt + 9 sub-agent dispatches,
 * all of which are bucketed `stuck` (parent live, child has spans but
 * no `subagent_return` and lastTs > 60s old). This is the exact shape
 * the user screenshotted in the bug report.
 *
 * Plain JS so Playwright `addInitScript({ path })` injects pre-app.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var parentId = 'eeeeeeee-1111-1111-1111-eeeeeeeeeeee';
  var sessions = [
    {
      id: parentId,
      source: 'claude-code',
      cwd: '/Users/dev/learn/claude-code-subagents',
      gitBranch: 'main',
      // Parent must look LIVE so children can be classified `stuck`
      // (see deriveSubAgentStatus.ts — parent live + lastTs > 60s = stuck).
      startedAt: now - 8 * 60000,
      lastActivityAt: now - 5000,
      spanCount: 30,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/learn/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var promptText = '我今天学习到了claude code的subagent 帮我详解一下这个功能';

  var spanCounter = 0;
  function sid(prefix) {
    spanCounter += 1;
    return 'span-' + prefix + '-' + String(spanCounter).padStart(4, '0');
  }

  var spans = [
    // The lone parent prompt — drives deriveTitle / deriveTaskLine / counters.
    { id: sid('p'), sessionId: parentId, timestamp: now - 8 * 60000, isSidechain: false,
      action: { kind: 'user_message', text: promptText, isMeta: false }, raw: {} },
    { id: sid('p'), sessionId: parentId, timestamp: now - 8 * 60000 + 2000, isSidechain: false,
      action: { kind: 'assistant_text', text: "Let me dispatch parallel research agents to cover all angles." }, raw: {} },
  ];

  // 9 stuck sub-agents — parent dispatches each, child has activity > 60s ago,
  // never returns. Each child gets its own session id.
  var topics = [
    'overview-of-task-tool',
    'agentType-config',
    'lifecycle-hooks',
    'parent-child-comm',
    'context-isolation',
    'parallel-vs-serial',
    'failure-handling',
    'token-budgets',
    'real-world-examples',
  ];

  for (var i = 0; i < topics.length; i++) {
    var childId = 'cccccccc-' + String(i).padStart(4, '0') + '-cccc-cccc-cccccccccccc';
    var dispatchId = sid('disp');
    // Parent-side dispatch span
    spans.push({
      id: dispatchId, sessionId: parentId,
      timestamp: now - (7 - i * 0.1) * 60000, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: 'research-agent',
        childSessionId: childId,
        prompt: 'Research: ' + topics[i] }, raw: {},
    });
    // Child-side spans (sidechain) — start, do work, then go silent > 60s ago.
    spans.push({
      id: sid('c' + i), sessionId: childId,
      timestamp: now - (7 - i * 0.1) * 60000 + 500, isSidechain: true,
      action: { kind: 'user_message', text: 'Research: ' + topics[i], isMeta: false }, raw: {},
    });
    spans.push({
      id: sid('c' + i), sessionId: childId,
      // > 60s ago = stuck threshold met
      timestamp: now - 90 * 1000 - i * 500, isSidechain: true, durationMs: 32,
      action: { kind: 'file_read', filePath: '/Users/dev/learn/notes/' + topics[i] + '.md',
        offset: 1, limit: 200, bytesReturned: 1842 }, raw: {},
    });
  }

  // Recent parent-side action so MainAgentStrip's LAST breadcrumb is meaningful.
  spans.push({
    id: sid('p'), sessionId: parentId, timestamp: now - 5000, isSidechain: false, durationMs: 14,
    action: { kind: 'bash', command: 'ls -la docs/', exitCode: 0, stdout: 'total 12\n', stderr: '', timedOut: false }, raw: {},
  });

  var spansBySession = {};
  spansBySession[parentId] = spans;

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
