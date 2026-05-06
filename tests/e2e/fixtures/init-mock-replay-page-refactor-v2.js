/**
 * Tauri IPC mock for replay-page-refactor-v2 QA.
 *
 * Exposes window.__SCENARIOS__ with three pre-built scenarios picked at
 * load time via ?scenario= query string:
 *   - empty             : no spans yet (CurrentActionBlock empty state, all
 *                         5 role cards idle).
 *   - single-active     : one BASH action by the parent + one active dev
 *                         subagent (other 4 roles idle).
 *   - mixed             : long BASH summary (clamped) + designer active +
 *                         dev ×3 active + qa recently-finished + reviewer
 *                         error + pm idle.
 *
 * Mocks list_agent_roles to return the canonical 5 so the strip lights up
 * deterministically without reading the real .claude/agents/ dir.
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var url = new URL(window.location.href);
  var scenario = url.searchParams.get('scenario') || 'mixed';

  var parentId = 'aaaaaaaa-1111-1111-1111-aaaaaaaaaaaa';

  function sess(spanCount, lastActivityOffset) {
    return {
      id: parentId, source: 'claude-code',
      cwd: '/Users/dev/workspace/agent-viz', gitBranch: 'main',
      startedAt: now - 8 * 60000,
      lastActivityAt: now - (lastActivityOffset == null ? 5000 : lastActivityOffset),
      spanCount: spanCount, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/agent-viz/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    };
  }

  var spanCounter = 0;
  function sid(p) { spanCounter += 1; return 'span-' + p + '-' + String(spanCounter).padStart(4, '0'); }

  function dispatch(role, childId, prompt, ts) {
    var id = sid('disp');
    return {
      id: id, sessionId: parentId, timestamp: ts, isSidechain: false,
      action: { kind: 'subagent_dispatch', agentType: role, childSessionId: childId, prompt: prompt },
      raw: {},
    };
  }
  function childMsg(childId, ts, text) {
    return {
      id: sid('cm'), sessionId: childId, timestamp: ts, isSidechain: true,
      action: { kind: 'user_message', text: text, isMeta: false }, raw: {},
    };
  }
  function childBash(childId, ts, cmd) {
    return {
      id: sid('cb'), sessionId: childId, timestamp: ts, isSidechain: true, durationMs: 12,
      action: { kind: 'bash', command: cmd, exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {},
    };
  }
  function childReturn(childId, ts, ok, parentSpanId) {
    return {
      id: sid('ret'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: { kind: 'subagent_return', childSessionId: childId, parentSpanId: parentSpanId, ok: ok, output: ok ? 'done' : 'fail' },
      raw: {},
    };
  }
  function parentBash(ts, cmd) {
    return {
      id: sid('p'), sessionId: parentId, timestamp: ts, isSidechain: false, durationMs: 14,
      action: { kind: 'bash', command: cmd, exitCode: 0, stdout: '', stderr: '', timedOut: false }, raw: {},
    };
  }
  function parentEdit(ts, fp) {
    return {
      id: sid('p'), sessionId: parentId, timestamp: ts, isSidechain: false, durationMs: 9,
      action: { kind: 'file_edit', filePath: fp, oldString: 'a', newString: 'b' }, raw: {},
    };
  }
  function userMsg(ts, text) {
    return {
      id: sid('u'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: { kind: 'user_message', text: text, isMeta: false }, raw: {},
    };
  }

  var scenarios = {};

  // ── empty: zero spans, just a session row so AgentDetail mounts.
  scenarios.empty = (function () {
    return {
      sessions: [sess(0, 5000)],
      spans: [],
    };
  })();

  // ── single-active: parent bash + one dev subagent active.
  scenarios['single-active'] = (function () {
    var devChild = 'cccccccc-d-1111-1111-cccccccccccc';
    var spans = [
      userMsg(now - 6 * 60000, 'Refactor the replay page'),
      parentBash(now - 4000, 'bun run typecheck'),
      dispatch('dev', devChild, 'Implement CurrentActionBlock', now - 30000),
      childMsg(devChild, now - 29000, 'Implement CurrentActionBlock'),
      childBash(devChild, now - 2000, 'bun run test'),
    ];
    return { sessions: [sess(spans.length, 2000)], spans: spans };
  })();

  // ── mixed: full state matrix.
  scenarios.mixed = (function () {
    var designerChild = 'cccccccc-de-1-1111-cccccccccccc';
    var devChild1 = 'cccccccc-dv-1-1111-cccccccccccc';
    var devChild2 = 'cccccccc-dv-2-1111-cccccccccccc';
    var devChild3 = 'cccccccc-dv-3-1111-cccccccccccc';
    var qaChild = 'cccccccc-qa-1-1111-cccccccccccc';
    var reviewChild = 'cccccccc-rv-1-1111-cccccccccccc';

    var longBash = 'bun run typecheck && bun run test && bun run lint --fix --cache --reporter=verbose';

    var dDesigner = dispatch('designer', designerChild, 'Spec component visuals', now - 60000);
    var dDev1 = dispatch('dev', devChild1, 'Build CurrentActionBlock', now - 50000);
    var dDev2 = dispatch('dev', devChild2, 'Build SubAgentRosterStrip', now - 48000);
    var dDev3 = dispatch('dev', devChild3, 'Wire selectors', now - 45000);
    var dQa = dispatch('qa', qaChild, 'Run e2e suite', now - 90000);
    var dRev = dispatch('reviewer', reviewChild, 'Pre-merge review', now - 120000);

    var spans = [
      userMsg(now - 8 * 60000, 'Ship replay refactor v2'),
      // Parent latest = a long bash command (drives CurrentActionBlock).
      parentEdit(now - 9000, 'src/replay/CurrentActionBlock.tsx'),
      parentBash(now - 1500, longBash),
      // Designer: active
      dDesigner,
      childMsg(designerChild, now - 59000, 'Spec component visuals'),
      childBash(designerChild, now - 4000, 'open mockup.fig'),
      // Dev: 3 concurrent active instances (×3 badge)
      dDev1,
      childMsg(devChild1, now - 49000, 'Build CurrentActionBlock'),
      childBash(devChild1, now - 3000, 'bun run test --watch'),
      dDev2,
      childMsg(devChild2, now - 47000, 'Build SubAgentRosterStrip'),
      childBash(devChild2, now - 2500, 'bun run dev'),
      dDev3,
      childMsg(devChild3, now - 44000, 'Wire selectors'),
      childBash(devChild3, now - 6000, 'bun run typecheck'),
      // QA: recently-finished (returned 10 s ago, within 30 s cool-down)
      dQa,
      childMsg(qaChild, now - 89000, 'Run e2e suite'),
      childBash(qaChild, now - 20000, 'bunx playwright test'),
      childReturn(qaChild, now - 10000, true, dQa.id),
      // Reviewer: error
      dRev,
      childMsg(reviewChild, now - 119000, 'Pre-merge review'),
      childBash(reviewChild, now - 30000, 'cargo check'),
      childReturn(reviewChild, now - 25000, false, dRev.id),
      // PM: never dispatched → idle
    ];
    return { sessions: [sess(spans.length, 1500)], spans: spans };
  })();

  var picked = scenarios[scenario] || scenarios.mixed;
  var spansBySession = {};
  spansBySession[parentId] = picked.spans;

  window.__MOCK_FIXTURE__ = {
    now: now,
    scenario: scenario,
    sessions: picked.sessions,
    spansBySession: spansBySession,
  };
  window.__MOCK_FIXTURE_IDS__ = { parent: parentId };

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
          // Canonical 5 — even when the underlying fs read would fail.
          return Promise.resolve(['pm', 'designer', 'dev', 'qa', 'reviewer']);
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
