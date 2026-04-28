/**
 * Tauri IPC mock for sidebar-title-project QA.
 *
 * Six sessions covering every project-label `data-project-source` value
 * the spec asks QA to capture (plus AC-24 multi-project breakdown):
 *
 *   - 3 in `agent-viz`            (basename group)
 *   - 1 in `agent-viz/src`        (parent-disambig — common-leaf 'src')
 *   - 1 in `Private`              (basename, second project for AC-24)
 *   - 1 with NO cwd               (missing — italic + tertiary)
 *
 * Mirrors the IPC contract of `init-mock.js` (transformCallback ids,
 * `get_session_spans`, plugin:event|listen, etc.).
 */
(function () {
  var now = Date.now();
  var ids = [
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    '33333333-3333-3333-3333-333333333333',
    '44444444-4444-4444-4444-444444444444',
    '55555555-5555-5555-5555-555555555555',
    '66666666-6666-6666-6666-666666666666',
  ];

  var sessions = [
    {
      id: ids[0], source: 'claude-code',
      cwd: '/Users/mengxionghan/workspace/agent-viz', gitBranch: 'main',
      startedAt: now - 5 * 60000, lastActivityAt: now - 3000,
      spanCount: 47, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/agent-viz/' + ids[0] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: ids[1], source: 'claude-code',
      cwd: '/Users/mengxionghan/workspace/agent-viz', gitBranch: 'feat/sidebar-title',
      startedAt: now - 12 * 60000, lastActivityAt: now - 5000,
      spanCount: 12, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/agent-viz/' + ids[1] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: ids[2], source: 'claude-code',
      cwd: '/Users/mengxionghan/workspace/agent-viz', gitBranch: 'main',
      startedAt: now - 25 * 60000, lastActivityAt: now - 8000,
      spanCount: 88, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/agent-viz/' + ids[2] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: ids[3], source: 'claude-code',
      cwd: '/Users/mengxionghan/workspace/agent-viz/src', gitBranch: 'feat/selectors',
      startedAt: now - 8 * 60000, lastActivityAt: now - 12000,
      spanCount: 18, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/agent-viz-src/' + ids[3] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: ids[4], source: 'claude-code',
      cwd: '/Users/mengxionghan/workspace/Private', gitBranch: 'main',
      startedAt: now - 60 * 60000, lastActivityAt: now - 18000,
      spanCount: 6, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/Private/' + ids[4] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
    {
      id: ids[5], source: 'claude-code',
      cwd: null, gitBranch: null,
      startedAt: now - 2 * 60000, lastActivityAt: now - 5000,
      spanCount: 3, unparsedCount: 0,
      filePath: '/Users/mengxionghan/.claude/projects/orphan/' + ids[5] + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var titles = [
    'Implement OAuth2 token refresh end-to-end.',
    'Refactor the sidebar selectors module.',
    'Optimize the swimlane virtualizer for 5,000-span sessions.',
    'Audit selector files under src for dead code.',
    'Outline the Private vault redesign.',
    'Run an experiment without saving anything to disk.',
  ];

  var counter = 0;
  function sid(s) { counter += 1; return 'span-' + s.slice(0, 4) + '-' + String(counter).padStart(4, '0'); }

  var spansBySession = {};
  for (var i = 0; i < ids.length; i++) {
    spansBySession[ids[i]] = [{
      id: sid(ids[i]),
      sessionId: ids[i],
      timestamp: sessions[i].startedAt,
      isSidechain: false,
      action: { kind: 'user_message', text: titles[i], isMeta: false },
      raw: {},
    }];
  }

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
          var spans = (window.__MOCK_FIXTURE__.spansBySession[sidArg] || []);
          if (args && typeof args.since === 'number') {
            return Promise.resolve(spans.filter(function (s) { return s.timestamp >= args.since; }));
          }
          return Promise.resolve(spans);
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
