/**
 * Tauri IPC mock for main-agent-strip-counters-split QA (v0.4.12 hotfix).
 *
 * Scenarios (?scenario=...):
 *   - main-only        : MAIN spans only, known model (sonnet) → no SUB/TOTAL segments.
 *   - main-sub         : MAIN + SUB known models → all 3 tier segments + active label.
 *   - main-sub-acompact: MAIN + SUB + acompact spans → adds acompact footer.
 *   - unknown-model    : custom source + non-prefix model → all costs render `—`.
 *   - active-collapse  : wallClock ≈ active (within 60s) → omits `· active …`.
 *   - empty            : zero spans, no started/active row, no footer.
 *
 * tokenUsage shape mirrors src/types/agent.ts TokenUsageSchema.
 * Spans tag .raw.agentId = 'acompact-…' for acompact detection (per
 * src/replay/selectors/isAcompactSnapshot.ts AC9 implementation).
 */
(function () {
  var realNow = Date.now();
  var now = realNow;
  Date.now = function () { return now; };

  var url = new URL(window.location.href);
  var scenario = url.searchParams.get('scenario') || 'main-sub-acompact';

  var parentId = 'bbbbbbbb-3333-3333-3333-bbbbbbbbbbbb';

  function sess(o) {
    return Object.assign({
      id: parentId, source: 'claude-code',
      cwd: '/Users/dev/workspace/agent-viz', gitBranch: 'main',
      startedAt: now - 25 * 60 * 60 * 1000, // default: 25h ago wall-clock
      lastActivityAt: now - 5000,
      spanCount: 0, unparsedCount: 0,
      filePath: '/Users/dev/.claude/projects/agent-viz/' + parentId + '.jsonl',
      jsonlVersion: '2.1.89',
    }, o || {});
  }

  var counter = 0;
  function sid(p) { counter += 1; return 'sp-' + p + '-' + String(counter).padStart(4, '0'); }

  function tu(input, output, cacheRead, cacheCreate) {
    return { input: input, output: output, cacheRead: cacheRead, cacheCreate: cacheCreate };
  }

  // MAIN parent bash with token usage + sonnet pricing.
  function mainBash(ts, cmd, usage, model) {
    return {
      id: sid('mb'), sessionId: parentId, timestamp: ts, isSidechain: false, durationMs: 14,
      model: model || 'claude-sonnet-4-5-20250929',
      tokenUsage: usage,
      action: { kind: 'bash', command: cmd, exitCode: 0, stdout: '', stderr: '', timedOut: false },
      raw: {},
    };
  }
  function mainEdit(ts, fp, usage, model) {
    return {
      id: sid('me'), sessionId: parentId, timestamp: ts, isSidechain: false, durationMs: 9,
      model: model || 'claude-sonnet-4-5-20250929',
      tokenUsage: usage,
      action: { kind: 'file_edit', filePath: fp, oldString: 'a', newString: 'b', replaceAll: false },
      raw: {},
    };
  }
  function userMsg(ts, text) {
    return {
      id: sid('u'), sessionId: parentId, timestamp: ts, isSidechain: false,
      action: { kind: 'user_message', text: text, isMeta: false }, raw: {},
    };
  }
  // SUB sidechain span (still attributed to parent sessionId per session_index.rs).
  function subBash(ts, cmd, usage, model) {
    return {
      id: sid('sb'), sessionId: parentId, timestamp: ts, isSidechain: true, durationMs: 18,
      model: model || 'claude-opus-4-1-20250805',
      tokenUsage: usage,
      action: { kind: 'bash', command: cmd, exitCode: 0, stdout: '', stderr: '', timedOut: false },
      raw: { agentId: 'a1b2c3d4e5f60718' },
    };
  }
  function subEdit(ts, fp, usage, model) {
    return {
      id: sid('se'), sessionId: parentId, timestamp: ts, isSidechain: true, durationMs: 11,
      model: model || 'claude-opus-4-1-20250805',
      tokenUsage: usage,
      action: { kind: 'file_edit', filePath: fp, oldString: 'a', newString: 'b', replaceAll: false },
      raw: { agentId: 'a1b2c3d4e5f60718' },
    };
  }
  // acompact snapshot span — agentId prefix triggers isAcompactSnapshot.
  function acompactSpan(ts, usage) {
    return {
      id: sid('ac'), sessionId: parentId, timestamp: ts, isSidechain: true, durationMs: 5,
      model: 'claude-sonnet-4-5-20250929',
      tokenUsage: usage,
      action: { kind: 'assistant_text', text: 'compact summary' },
      raw: { agentId: 'acompact-e4aa65fcb8cc149a' },
    };
  }

  var scenarios = {};

  // Spread spans across the 25h wall-clock with a few real bursts so
  // active < wallClock (AC5/AC6 active-vs-wall-clock label). Each burst
  // is a tight cluster (gaps < 5min); inter-burst gaps are 4-6h (idle).
  function burst(baseTs, count, makeSpan) {
    var out = [];
    for (var i = 0; i < count; i++) out.push(makeSpan(baseTs + i * 30_000));
    return out;
  }

  // ── main-only — MAIN parent activity only.
  scenarios['main-only'] = (function () {
    var burst1 = burst(now - 24 * 3600_000, 8, function (t) {
      return mainBash(t, 'bun run typecheck', tu(2200, 480, 18000, 4500));
    });
    var burst2 = burst(now - 20 * 3600_000, 6, function (t) {
      return mainEdit(t, 'src/replay/MainAgentStrip.tsx', tu(3100, 720, 25000, 5200));
    });
    var burst3 = burst(now - 6 * 3600_000, 12, function (t) {
      return mainBash(t, 'bun run test', tu(4200, 880, 32000, 6100));
    });
    var spans = [userMsg(now - 25 * 3600_000, 'Refactor strip')]
      .concat(burst1).concat(burst2).concat(burst3);
    return { sessions: [sess({ spanCount: spans.length, lastActivityAt: now - 5000 })], spans: spans };
  })();

  // ── main-sub — MAIN parent + SUB sidechain (canonical case).
  scenarios['main-sub'] = (function () {
    var spans = [userMsg(now - 25 * 3600_000, 'Ship feature')];
    spans = spans.concat(burst(now - 24 * 3600_000, 10, function (t) {
      return mainBash(t, 'bun run typecheck', tu(2400, 510, 19000, 4700));
    }));
    spans = spans.concat(burst(now - 20 * 3600_000, 8, function (t) {
      return mainEdit(t, 'src/replay/MainAgentStrip.tsx', tu(3200, 640, 26000, 5100));
    }));
    // SUB bursts — one big QA dispatch (opus pricing, expensive).
    spans = spans.concat(burst(now - 18 * 3600_000, 35, function (t) {
      return subBash(t, 'bunx playwright test', tu(8500, 2100, 95000, 18000));
    }));
    spans = spans.concat(burst(now - 12 * 3600_000, 25, function (t) {
      return subEdit(t, 'tests/e2e/foo.spec.ts', tu(7200, 1800, 82000, 15000));
    }));
    spans = spans.concat(burst(now - 4 * 3600_000, 15, function (t) {
      return mainBash(t, 'bun run build', tu(2800, 600, 22000, 4900));
    }));
    return { sessions: [sess({ spanCount: spans.length, lastActivityAt: now - 5000 })], spans: spans };
  })();

  // ── main-sub-acompact — same as main-sub plus 14 acompact snapshot spans.
  scenarios['main-sub-acompact'] = (function () {
    var base = scenarios['main-sub'];
    var spans = base.spans.slice();
    for (var i = 0; i < 14; i++) {
      spans.push(acompactSpan(now - (22 - i) * 3600_000, tu(120000, 8500, 1900000, 0)));
    }
    return { sessions: [sess({ spanCount: spans.length, lastActivityAt: now - 5000 })], spans: spans };
  })();

  // ── unknown-model — uses a model not in any prefix table; source 'custom'.
  scenarios['unknown-model'] = (function () {
    var spans = [userMsg(now - 3600_000, 'Try unknown model')];
    spans = spans.concat(burst(now - 3000_000, 6, function (t) {
      return mainBash(t, 'bun run check', tu(1200, 280, 8500, 1900), 'gpt-future-x9');
    }));
    spans = spans.concat(burst(now - 2400_000, 8, function (t) {
      return subBash(t, 'pytest', tu(2200, 480, 16000, 3500), 'gpt-future-x9');
    }));
    return {
      sessions: [sess({
        source: 'custom',
        spanCount: spans.length,
        startedAt: now - 3600_000,
        lastActivityAt: now - 5000,
      })],
      spans: spans,
    };
  })();

  // ── active-collapse — short session, no idle gaps (active ≈ wallClock).
  scenarios['active-collapse'] = (function () {
    var spans = [userMsg(now - 120_000, 'Quick run')];
    for (var i = 0; i < 12; i++) {
      spans.push(mainBash(now - 110_000 + i * 8_000, 'bun run typecheck', tu(1100, 240, 7500, 1700)));
    }
    return {
      sessions: [sess({
        spanCount: spans.length,
        startedAt: now - 120_000,
        lastActivityAt: now - 5000,
      })],
      spans: spans,
    };
  })();

  // ── empty — zero spans.
  scenarios['empty'] = (function () {
    return {
      sessions: [sess({ spanCount: 0, startedAt: now - 30_000, lastActivityAt: now - 30_000 })],
      spans: [],
    };
  })();

  var picked = scenarios[scenario] || scenarios['main-sub-acompact'];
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

  // Live-stream helper: appends a span to the parent and emits a tail event
  // so AC11 (counters update incrementally as spans stream) can be filmed.
  window.__MOCK_APPEND_SPAN__ = function (extra) {
    var s = mainBash(now - 1000, 'bun run typecheck', tu(2500, 540, 19500, 4800));
    if (extra) Object.assign(s, extra);
    window.__MOCK_FIXTURE__.spansBySession[parentId].push(s);
    window.__MOCK_EMIT__('session-updated', parentId);
    return s;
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
