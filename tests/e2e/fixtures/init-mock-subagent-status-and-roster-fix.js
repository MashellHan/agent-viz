/**
 * Tauri IPC mock for `subagent-status-and-roster-fix` QA.
 *
 * Three scenarios exercising the post-fix data plane:
 *   - all-done      : 5 canonical roles each with `subagent_return.ok=true`
 *                     ⇒ chip bar shows ≥1 done · 0 stuck · 0 failed,
 *                       OTHER bucket hidden, every canonical card non-empty.
 *   - mixed-failure : one running + one done + one failed dispatch ⇒ chip bar
 *                     reads `1 done · 1 failed · 1 active`. Verifies AC2/AC3.
 *   - other-bucket  : one ad-hoc (non-canonical) `harness-doctor` dispatch ⇒
 *                     OTHER card RENDERS (AC13 regression guard).
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var url = new URL(window.location.href);
  var scenario = url.searchParams.get('scenario') || 'all-done';

  var parentId = 'bbbbbbbb-2222-2222-2222-bbbbbbbbbbbb';

  function sess(spanCount) {
    return {
      id: parentId,
      source: 'claude-code',
      cwd: '/Users/dev/workspace/agent-viz',
      gitBranch: 'main',
      startedAt: now - 10 * 60000,
      lastActivityAt: now - 1500,
      spanCount: spanCount,
      unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/agent-viz/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    };
  }

  var counter = 0;
  function sid(p) { counter += 1; return 'span-' + p + '-' + String(counter).padStart(4, '0'); }

  function userMsg(ts, text) {
    return {
      id: sid('u'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: { kind: 'user_message', text: text, isMeta: false }, raw: {},
    };
  }
  function dispatch(role, childId, prompt, ts, toolUseId) {
    return {
      id: sid('disp'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: {
        kind: 'subagent_dispatch',
        agentType: role,
        childSessionId: childId,
        prompt: prompt,
        toolUseId: toolUseId,
      }, raw: {},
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
      action: { kind: 'bash', command: cmd, exitCode: 0, stdout: '', stderr: '', timedOut: false },
      raw: {},
    };
  }
  function ret(childId, ts, ok, parentSpanId) {
    return {
      id: sid('ret'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: {
        kind: 'subagent_return',
        childSessionId: childId,
        parentSpanId: parentSpanId,
        ok: ok,
        output: ok ? 'shipped' : 'failed: typecheck error',
      }, raw: {},
    };
  }

  var scenarios = {};

  // ── all-done: full PM→Reviewer pipeline, every dispatch returned ok=true.
  scenarios['all-done'] = (function () {
    var roles = ['pm', 'designer', 'dev', 'qa', 'reviewer'];
    var spans = [userMsg(now - 9 * 60000, 'Run /feature subagent-fix')];
    roles.forEach(function (role, i) {
      var childId = 'cccccccc-' + role.slice(0, 2) + '-1-1111-cccccccccccc';
      var d = dispatch(role, childId, 'Do the ' + role + ' work', now - (5 - i) * 60000, 'toolu_' + role);
      spans.push(d);
      spans.push(childMsg(childId, now - (5 - i) * 60000 + 1000, 'starting'));
      spans.push(childBash(childId, now - (5 - i) * 60000 + 2000, 'bun run test'));
      spans.push(ret(childId, now - (5 - i) * 4000, true, d.id));
    });
    return { sessions: [sess(spans.length)], spans: spans };
  })();

  // ── mixed-failure: 1 active + 1 done + 1 failed.
  scenarios['mixed-failure'] = (function () {
    var devChild = 'cccccccc-dv-9-1111-cccccccccccc';
    var qaChild = 'cccccccc-qa-9-1111-cccccccccccc';
    var revChild = 'cccccccc-rv-9-1111-cccccccccccc';
    var dDev = dispatch('dev', devChild, 'Implement parser branch', now - 90000, 'toolu_dev_x');
    var dQa = dispatch('qa', qaChild, 'Run e2e suite', now - 70000, 'toolu_qa_x');
    var dRev = dispatch('reviewer', revChild, 'Pre-merge review', now - 60000, 'toolu_rev_x');
    var spans = [
      userMsg(now - 6 * 60000, 'Hotfix subagent status'),
      // Dev: still active (no return)
      dDev,
      childMsg(devChild, now - 89000, 'starting parser'),
      childBash(devChild, now - 3000, 'cargo test'),
      // QA: done ok
      dQa,
      childMsg(qaChild, now - 69000, 'running'),
      childBash(qaChild, now - 50000, 'bunx playwright test'),
      ret(qaChild, now - 8000, true, dQa.id),
      // Reviewer: failed
      dRev,
      childMsg(revChild, now - 59000, 'reviewing'),
      childBash(revChild, now - 50000, 'cargo check'),
      ret(revChild, now - 6000, false, dRev.id),
    ];
    return { sessions: [sess(spans.length)], spans: spans };
  })();

  // ── other-bucket: ad-hoc non-canonical role (regression guard AC13).
  scenarios['other-bucket'] = (function () {
    var hdChild = 'cccccccc-hd-9-1111-cccccccccccc';
    var d = dispatch('harness-doctor', hdChild, 'Audit hooks', now - 30000, 'toolu_hd');
    var spans = [
      userMsg(now - 60000, 'Audit harness'),
      d,
      childMsg(hdChild, now - 29000, 'auditing'),
      childBash(hdChild, now - 5000, 'cat .claude/settings.json'),
      ret(hdChild, now - 1000, true, d.id),
    ];
    return { sessions: [sess(spans.length)], spans: spans };
  })();

  var picked = scenarios[scenario] || scenarios['all-done'];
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
