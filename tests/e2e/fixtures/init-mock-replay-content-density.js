/**
 * Tauri IPC mock for replay-content-density QA.
 *
 * Goals (per 00-spec B1/B2/B3):
 *   - 10 stuck sub-agent dispatches → exercises B3 (click each card → Inspector
 *     populates either with child transcript or honest empty-state with
 *     mirrored STUCK badge — never a blank panel).
 *   - 1 ACTIVE non-canonical sub-agent (`general-purpose`) → exercises B2's
 *     OTHER aggregator card (right end of strip) AND active-card body row.
 *   - 1 ACTIVE canonical 'dev' sub-agent with recent child activity →
 *     exercises B2's active-role ring + populated body, AND when its
 *     dispatch is the latest visible non-sidechain parent span (briefly,
 *     just before the ls -la), B1 drilled state.
 *   - The "latest" parent span is the dev dispatch (active) so
 *     CurrentActionBlock should render `parent-drilled` if the child spans
 *     are loaded into the in-store sessions map (the lazy-load path).
 *
 * Exposes `window.__TEST_HOOKS__` with helpers for the spec to:
 *   - prime the replay store with child sessions (setFrames) so drilled
 *     state has the data it needs without depending on Replay-mode hydration.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var parentId = 'dddddddd-2222-2222-2222-dddddddddddd';
  var devChildId = 'aaaaaaaa-dev0-aaaa-aaaa-aaaaaaaaaaaa';
  var gpChildId = 'bbbbbbbb-gp00-bbbb-bbbb-bbbbbbbbbbbb';

  var sessions = [
    {
      id: parentId,
      source: 'claude-code',
      cwd: '/Users/dev/workspace/agent-viz',
      gitBranch: 'main',
      startedAt: now - 10 * 60000,
      lastActivityAt: now - 1500,
      spanCount: 60,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/agent-viz/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    },
  ];

  var spanCounter = 0;
  function sid(prefix) {
    spanCounter += 1;
    return 'span-' + prefix + '-' + String(spanCounter).padStart(4, '0');
  }

  var spans = [];

  // Lone parent prompt
  spans.push({
    id: sid('p'), sessionId: parentId, timestamp: now - 10 * 60000, isSidechain: false,
    action: { kind: 'user_message', text: 'Build the replay-content-density hotfix end to end.', isMeta: false }, raw: {},
  });
  spans.push({
    id: sid('p'), sessionId: parentId, timestamp: now - 10 * 60000 + 2000, isSidechain: false,
    action: { kind: 'assistant_text', text: 'Dispatching research + dev sub-agents.' }, raw: {},
  });

  // 10 STUCK sub-agent dispatches (research-agent type — non-canonical too,
  // so they bucket into OTHER alongside general-purpose for the rollup).
  // Half have a childSessionId with non-meta spans (transcript exists),
  // half have undefined childSessionId (no-child variant of empty state).
  var topics = [
    'task-tool-overview',
    'agent-config',
    'lifecycle-hooks',
    'parent-child-comm',
    'context-isolation',
    'parallel-vs-serial',
    'failure-handling',
    'token-budgets',
    'real-world-examples',
    'compaction-recovery',
  ];

  var stuckChildSessionIds = [];
  for (var i = 0; i < topics.length; i++) {
    var hasChild = i % 2 === 0; // 5 with child sessions, 5 without
    var childId = hasChild
      ? 'eeeeeeee-' + String(i).padStart(4, '0') + '-eeee-eeee-eeeeeeeeeeee'
      : undefined;
    var dispatchId = sid('disp');
    spans.push({
      id: dispatchId, sessionId: parentId,
      timestamp: now - (8 - i * 0.05) * 60000, isSidechain: false,
      action: {
        kind: 'subagent_dispatch',
        agentType: 'research-agent',
        childSessionId: childId,
        prompt: 'Research: ' + topics[i],
      }, raw: {},
    });
    if (hasChild) {
      stuckChildSessionIds.push(childId);
      // Child session: 1 user_message + 1 file_read >60s ago (stuck).
      spans.push({
        id: sid('c' + i), sessionId: childId, timestamp: now - (8 - i * 0.05) * 60000 + 500, isSidechain: true,
        action: { kind: 'user_message', text: 'Research: ' + topics[i], isMeta: false }, raw: {},
      });
      spans.push({
        id: sid('c' + i), sessionId: childId,
        timestamp: now - 120 * 1000 - i * 500, isSidechain: true, durationMs: 32,
        action: { kind: 'file_read', filePath: '/Users/dev/notes/' + topics[i] + '.md',
          offset: 1, limit: 200, bytesReturned: 1842 }, raw: {},
      });
    }
  }

  // ACTIVE general-purpose sub-agent (non-canonical → OTHER bucket).
  // Dispatch < 5 min old (active), child has spans within last 30 s.
  var gpDispatchId = sid('disp-gp');
  spans.push({
    id: gpDispatchId, sessionId: parentId,
    timestamp: now - 90 * 1000, isSidechain: false,
    action: {
      kind: 'subagent_dispatch',
      agentType: 'general-purpose',
      childSessionId: gpChildId,
      prompt: 'Investigate why bun test flakes intermittently.',
    }, raw: {},
  });
  spans.push({
    id: sid('cgp'), sessionId: gpChildId, timestamp: now - 90 * 1000 + 200, isSidechain: true,
    action: { kind: 'user_message', text: 'Investigate flakes', isMeta: false }, raw: {},
  });
  spans.push({
    id: sid('cgp'), sessionId: gpChildId, timestamp: now - 20 * 1000, isSidechain: true, durationMs: 18,
    action: { kind: 'bash', command: 'bun test --reporter=verbose tests/e2e', exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {},
  });

  // ACTIVE canonical 'dev' sub-agent — drives B2 active card body + B1 drilled.
  var devDispatchId = sid('disp-dev');
  spans.push({
    id: devDispatchId, sessionId: parentId,
    timestamp: now - 60 * 1000, isSidechain: false,
    action: {
      kind: 'subagent_dispatch',
      agentType: 'dev',
      childSessionId: devChildId,
      prompt: 'Refactor CurrentActionBlock to support drilled state.',
    }, raw: {},
  });
  spans.push({
    id: sid('cdev'), sessionId: devChildId, timestamp: now - 60 * 1000 + 200, isSidechain: true,
    action: { kind: 'user_message', text: 'Refactor please', isMeta: false }, raw: {},
  });
  spans.push({
    id: sid('cdev'), sessionId: devChildId, timestamp: now - 3 * 1000, isSidechain: true, durationMs: 22,
    action: { kind: 'file_read', filePath: '/Users/dev/workspace/agent-viz/src/styles/tokens.css',
      offset: 1, limit: 200, bytesReturned: 4096 }, raw: {},
  });

  var spansBySession = {};
  spansBySession[parentId] = spans;
  spansBySession[devChildId] = spans.filter(function (s) { return s.sessionId === devChildId; });
  spansBySession[gpChildId] = spans.filter(function (s) { return s.sessionId === gpChildId; });
  for (var k = 0; k < stuckChildSessionIds.length; k++) {
    var cid = stuckChildSessionIds[k];
    spansBySession[cid] = spans.filter(function (s) { return s.sessionId === cid; });
  }

  window.__MOCK_FIXTURE__ = {
    now: now, sessions: sessions, spansBySession: spansBySession,
  };
  window.__MOCK_FIXTURE_IDS__ = {
    parent: parentId, devChild: devChildId, gpChild: gpChildId,
    stuckChildren: stuckChildSessionIds,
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
        case 'list_agent_roles':
          // Return canonical 5-roster so B2 OTHER comparison is meaningful
          return Promise.resolve([
            { name: 'pm' }, { name: 'designer' }, { name: 'dev' },
            { name: 'qa' }, { name: 'reviewer' },
          ]);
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
