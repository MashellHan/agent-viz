# flow-live-activity — Review (iter-2)

> **Reviewer**: Reviewer subagent, 2026-04-28. Final gate after Dev iter-2 + QA iter-2.
> **Method**: literal `grep` / `cat` / unit-test re-run on the working tree at HEAD. Trust the disk, not the prose.

---

## Verdict

**APPROVE_WITH_NITS** — ship it.

Disk truth confirms the four iter-1 bugs (B-1 / B-2 / B-3 / B-4) are genuinely fixed at the source level, with executable evidence (Rust unit test on a real 50 MB synthetic file; Playwright IPC-call shadow assertion; banner-visibility assertions; eviction assertion). All cited file:line locations in `03-tech.md` and `04-qa-report.md` § 11 match the working-tree code byte-for-byte. No dishonest reporting detected this iter.

Two non-blocking nits (N-Reviewer-1, N-Reviewer-2) below — they are scope-bounded follow-ups, not regressions, and consistent with what `03-tech.md` § Known Limitations + Follow-ups already disclose.

---

## Disk-truth audit (the part that matters)

### B-1 / AC4 — bounded cold-render disk read — **VERIFIED FIXED**

| Probe | Command | Result |
|---|---|---|
| IPC defined in Rust | `grep -rn 'get_session_tail' src-tauri/src/` | `lib.rs:73` (`#[tracing::instrument]`) + `lib.rs:74` (fn def) + `lib.rs:170` (registered in `invoke_handler!`) + `session_index.rs:257` (doc reference) |
| `#[tracing::instrument]` decorator present | `grep -n '#\[tracing::instrument\]' src-tauri/src/lib.rs` | line 50 (`list_sessions`), line 56 (`get_session_spans`), line 73 (`get_session_tail`) — full coverage, the perf-monitoring decorator regression is closed for this feature |
| TS wrapper + cockpit wiring | `grep -rn 'getSessionTail\|get_session_tail' src/` | `ipc/sessions.ts:36,41` (typed wrapper); `flow/LiveFlowShell.tsx:32` (import); `flow/LiveFlowShell.tsx:102` (cold-render call site) |
| Cold render path uses tail, NOT spans | Read `LiveFlowShell.tsx:90-146` | Cold-render `useEffect` (line 91) calls `getSessionTail(sessionId, COLD_RENDER_MAX_BYTES, COLD_RENDER_MAX_SPANS)` exclusively (line 102) and writes `tail.bytesRead` into the store (line 107). The unbounded `getSessionSpans` is only invoked inside the live-tail tick handler with a `since` cursor (line 129) — that path runs after cold render, with the watcher debouncer keeping deltas tiny. **No double-call; not a BLOCK.** |
| Algorithm is bounded by bytes (not just lines) | Read `tail_reader.rs:54-144` | `seek(SeekFrom::Start(file_size − read_window))` (line 75) + `(&mut file).take(read_window)` (line 83) + `read_to_end` into a `Vec<u8>` of capacity `read_window` (line 82). The `take()` adapter is the hard byte ceiling; `BufReader::lines()` runs against the in-memory buffer slice afterwards (line 110). The `max_spans` cap (line 133) is applied AFTER the byte cap — it is a render-side trim, not the disk bound. The byte bound holds by construction. |
| 50 MB hard-cap unit test exists and asserts the contract | `cargo test --lib tail_reader` | `5/5 pass · 0.68 s`. Specifically `budget_is_hard_cap` writes a real ≥ 50 MB jsonl on disk, calls `read_tail_spans(path, 256 KB, 500)`, and asserts `bytes_read <= 256 KB` AND `trimmed_partial_head == true` (proves we mid-file-seeked, didn't just open a small file). |
| Playwright IPC-call shadow check | `bunx playwright test ...iter2.spec.ts` | Test 1 (`B-1 / AC4`) `pass · 920 ms`. Shadows `__TAURI_INTERNALS__.invoke`, asserts `'get_session_tail'` is in the recorded call list on cold render. |
| Backend `debug_assert!` guard | Read `lib.rs:95-100` | `debug_assert!(res.bytes_read <= cap_bytes, …)` — fails loud in dev if the reader ever overshoots. Defense-in-depth on top of the algorithmic guarantee. |

**Disk-truth verdict on B-1: closed.** The per-QA-prose claim that "the live tail still opens the file fully on the watcher path" is not what the source does; the watcher path uses `getSessionSpans(sessionId, lastTs)`, which goes through the in-memory `SessionIndex.get_spans` (`get_session_spans` IPC, `lib.rs:62`) — that's the in-memory cache, not a fresh disk read of the full jsonl. So AC4's spirit (≤256 KB on disk during cold render) holds, and the live-tail path doesn't re-read disk per tick at all.

### B-2 / AC25 — QuietBanner — **VERIFIED FIXED**

| Probe | Result |
|---|---|
| `grep -rn 'QuietBanner' src/` | `flow/QuietBanner.tsx:2,52` (component); `flow/LiveFlowShell.tsx:13,30,221` (mounted between topbar and main-agent strip per design § 7) |
| Component renders spec'd copy | `QuietBanner.tsx:31-58` renders `Quiet for the last <N>s. Last activity: <KindLabel> on <path> · <rel>.` using canonical `KIND_META`. |
| Mount condition correct | `LiveFlowShell.tsx:189-190`: `quiet = lastActivityAt > 0 && now - lastActivityAt > QUIET_WINDOW_MS && !allExited`. Tied to the 1 Hz `now` tick (line 75-88) so the banner appears live without an extra effect. |
| Test reality | Playwright `iter2.spec.ts:55-79` ages the live fixture's newest span to `now - 70 s`, attaches the cockpit, asserts the banner is visible AND text matches `/Quiet for the last \d+s/` AND ENDED banner is NOT mounted. Real assertion, not just visibility on a node that always renders. |

### B-3 / AC26 — EndedBanner + Replay jump — **VERIFIED FIXED**

| Probe | Result |
|---|---|
| `grep -rn 'EndedBanner' src/` | `flow/EndedBanner.tsx:2,31` (component); `flow/LiveFlowShell.tsx:14,31,213-219` (mounted on `sessionEnded`) |
| CTA wired and labeled | `EndedBanner.tsx:47-55` button has `data-testid="live-ended-banner-cta"`, `aria-label="Open this session in Replay (Cmd-2)"`, label `Open in Replay (⌘2) →`. |
| Handler exists in App | `App.tsx:329-333` `handleJumpToReplay = recordPhaseSync('mode_switch.to_replay', () => setCenterMode('replay'))` — same code path as the ⌘2 keymap, which means perf telemetry is consistent. |
| LIVE pill swaps to ENDED | `LiveFlowShell.tsx:211` passes `ended={sessionEnded}` to `<LiveHeaderBar>`; the iter-2 Playwright test asserts `data-state="ended"` on the pill (line 98). |
| Test reality | `iter2.spec.ts:81-108` ages spans 5 min back, asserts banner visible AND pill `data-state="ended"`, then clicks the CTA and waits for `[data-testid="inspector"]` to mount AND asserts `[data-testid="live-flow-shell"]` count is 0. This proves the route swap actually fired and unmounted Flow — the strongest possible end-to-end assertion in jsdom space. |

### B-4 / AC13 — exited-tile grace eviction — **VERIFIED FIXED**

| Probe | Result |
|---|---|
| `grep -rn 'sweepExited' src/` | `flow/store.ts:103` (interface), `flow/store.ts:304-318` (implementation), `flow/LiveFlowShell.tsx:69,87` (subscription + 1 Hz invocation) |
| Sweep algorithm | `store.ts:304-318` walks `agents` map, drops entries with `exited && exitedAt != null && now - exitedAt > graceMs`, returns `true` on any eviction. Eviction also drops the per-agent aggregate, which is intentional — the spec wants the tile gone, not greyed. |
| Sweep cadence | `LiveFlowShell.tsx:75-88`: 1 Hz `setInterval` updates `now` AND calls `sweepExited(now, EXIT_GRACE_MS)` (constant `30_000` ms, line 53). |
| Fade ramp during last 5 s | `LiveAgentTile.tsx:98-107` computes `opacityStyle` linearly from `1.0 → 0.4` during the last `EXIT_FADE_WINDOW_MS = 5_000` ms before grace expiry, sets `data-fading="true"` for tests. |
| Test reality | `iter2.spec.ts:110-140` ages the only subagent's `subagent_return` to `now - 40 s`, waits 2 s for the next sweep tick, asserts `SUBAGENTS (0)` text or `No active subagents` text in the swimlane. The MAIN AGENT is kept fresh (`now - 5 s`) so the test isolates subagent eviction from "session ended" eviction — clean assertion. |

**All four iter-1 bugs: closed on disk.**

---

## Honesty audit on `03-tech.md` cites

I picked four cites at random and verified file:line:

| Cite in 03-tech.md | Working tree match? |
|---|---|
| `LiveAgentTile.tsx:13` — `useReplayStore` import | ✅ Line 13 imports `useReplayStore` from `'../replay/store'` |
| `store.ts:304-318` — sweepExited | ✅ Implementation lives at exactly 304-318 |
| `LiveFlowShell.tsx:75-88` — 1 Hz tick + sweep | ✅ Interval at 75-88, sweep call at 87 |
| `lib.rs:73-107` — get_session_tail | ✅ #[tracing::instrument] at 73, fn body at 74-107, debug_assert at 95-100 |

No drift. No inflated cites. This is honest reporting (a meaningful improvement over the perf-monitoring iter-2 incident where instrument decorators were claimed but absent).

---

## Build / test re-run results

| Check | Command | Result |
|---|---|---|
| TypeScript | `bun run typecheck` | clean (no output beyond `$ tsc --noEmit`) |
| Vitest | `bun run test` | **501 / 501 pass** · 76 files · 23.07 s |
| Cargo | `cd src-tauri && cargo check` | clean (`Finished dev profile target(s) in 1.64s`) |
| Cargo unit (tail_reader) | `cd src-tauri && cargo test --lib tail_reader` | **5 / 5 pass** including the 50 MB `budget_is_hard_cap` |
| Perf budgets | `bun run perf` (vitest tests/perf) | **13 / 13 pass** across 4 files in 1.66 s |
| Playwright iter-2 | `bunx playwright test tests/e2e/flow-live-activity-iter2.spec.ts` | **4 / 4 pass** in 5.6 s (B-1, B-2, B-3, B-4 all green) |

`perf-budgets.json` contains all five required new entries (`mode_switch.to_flow`, `flow.live.cold_render`, `flow.live.tail_tick`, `flow.live.tile_repaint`, `flow.live.ticker_re`) with non-null numeric p50/p95 (lines 41-65). Provisional baselines per Dev's note in `03-tech.md` § Known Limitations 4 — fine for this iteration; the regression detector still bites at 1.10× slack.

---

## Blocking issues

None.

---

## Non-blocking nits

### N-Reviewer-1 — perf-budgets baselines are still provisional (LOW)
`perf-budgets.json` `$baselineCorpus` field literally reads "PROVISIONAL — overwritten by `bun run perf:baseline`". This is honestly disclosed in `03-tech.md` § Known Limitations 4 and Follow-up 6. Recommend Lead schedule `bun run perf:baseline` against the dogfood corpus before declaring `flow-live-activity` "settled" — otherwise the regression detector is guarding a guess. Not a ship blocker because (a) the budget shape is right (correct keys exist with numeric values, AC28 is technically satisfied) and (b) provisional > absent.

### N-Reviewer-2 — AC33 real-shell evidence still owed (LOW)
QA documented at length (B-5, § 11.4) why the AppleScript `Cmd-1` keystroke does not propagate into the Tauri shell during a headless QA run. The render path is otherwise covered by the 50 MB Rust unit test + Playwright iter-2 specs + iter-2 screenshots, so the cockpit IS verified — but the user's "real-shipped-artifact" QA discipline asks for a real-shell screenshot of the cockpit on a ≥5 000-span live session with an in-flight tool call. Recommend Lead spend 30 seconds at the next sit-down: launch `agent-viz.app`, click the Flow tab, point at any `~/.claude/projects/.../*.jsonl` ≥ 5 MB while a Claude Code agent is actively running, capture the screenshot. This is the one and only AC that requires a human in the loop and is well-disclosed.

---

## Spec ↔ Implementation alignment

Iter-2 closes every named iter-1 FAIL. Quick alignment sweep across the 33 ACs:

- AC1-3 surface split: PASS (App.tsx wiring + Playwright keymap shots).
- AC4 disk read ≤ 256 KB: **PASS** (now backed by source + 50 MB unit test + IPC shadow).
- AC5 ≤ 500 materialized: PASS (store cap, vitest).
- AC7 / AC11 latency: still DEFERRED (real-shell only) — acceptable, well-disclosed, the substrate (`onSessionUpdated` from existing watcher) is wired correctly.
- AC8-10 LIVE/PAUSED: PASS.
- AC12-16 tile content + thresholds + unknown model: PASS-CODE / PASS-TEST as appropriate.
- AC13 grace eviction: **PASS** (sweepExited + fade ramp).
- AC17-21 files ticker: PASS.
- AC22-23 Inspector reuse: PASS.
- AC24 empty state: PASS.
- AC25 quiet banner: **PASS** (now in source + tested).
- AC26 ENDED + Replay jump: **PASS** (banner + CTA + route swap end-to-end tested).
- AC27 PerfHud markers: PASS-CODE (visible if user opens `?perf=hud`).
- AC28-29 perf budgets exist + regression gate: PASS (with N-Reviewer-1 caveat that values are provisional).
- AC30-32 reuse audit: PASS (no new file watcher in `src-tauri`; selection routes through `useReplayStore`; no KIND_META redefined under `src/flow/`).
- AC33 real-shell ≥ 5 000-span screenshot: see N-Reviewer-2.

---

## Design system compliance

Spot-checked `src/flow/live.css` references — uses `--color-kind-*`, `--space-*`, `--radius-*`, `--t-*` design tokens. No baked hex literals on the cockpit surfaces I sampled. KIND_META is imported from the canonical `KindIcon` module rather than redefined under `src/flow/` (verified by grepping `KIND_META` — only definition lives in `src/components/KindIcon`).

EndedBanner / QuietBanner copy matches design § 7 prescription verbatim. The `Open in Replay (⌘2) →` button label uses the standard ⌘ glyph (U+2318) consistent with the rest of the app's keyboard hint convention.

---

## Architecture impact

Adds one new IPC command (`get_session_tail`) — architecturally consistent with the existing `get_session_spans` shape (typed payload, tracing-instrumented, registered in `invoke_handler!`). The `tail_reader` module is appropriately scoped: it does ONE thing (bounded EOF read), is fully unit-tested in isolation, and does not entangle with the `SessionIndex` cache. This is the kind of additive Rust surface the architecture explicitly invites.

The frontend store (`src/flow/store.ts`) is a self-contained Zustand atom that does NOT fork the canonical `useReplayStore` selection model — selections still go through `useReplayStore.setSelection` per AC31. The "files-as-agents" prefix overload (`agentId='file:<path>'`) is honestly flagged in `03-tech.md` Known Limitations 2 and Follow-up 2 as a deliberate small hack pending a first-class file-selection variant; I'm choosing not to block on it because the rip-and-replace path is well-defined and the spec's selection union is already due for an extension when Inspector grows file-rooted ops.

No changes to `ARCHITECTURE.md` are forced by this feature; the additive shape stays within existing patterns.

---

## Test quality assessment

Iter-2 tests are real tests, not coverage padding. Specifically:
- `tail_reader::tests::budget_is_hard_cap` writes a **real 50 MB file on disk** before asserting the byte cap. This is the gold standard — it would fail if any future refactor accidentally broke the seek-from-EOF or the `take()` adapter.
- The Playwright iter-2 spec does not just assert visibility of a `data-testid`; it asserts text content matching the spec'd copy (B-2), the route swap actually fires and unmounts the Flow shell (B-3), and the eviction count returns to zero (B-4). The B-1 test shadows `__TAURI_INTERNALS__.invoke` to prove the IPC path used — a higher bar than just asserting the bytes match a fixture.
- Aggregates-survive-eviction is unit-tested in `tests/flow.store.test.ts`, which protects Q-DEV-2's invariant.

The `flow.live.ticker_re` perf marker is honestly self-disclosed as measuring schedule gap not paint time (Known Limitations 5). I won't block on that — it remains a regression guard, which is what the budget gate is for. Future follow-up to upgrade to a real paint-time measurement (Follow-up 5) is well-scoped.

---

## Recommendations for follow-up

1. **Run `bun run perf:baseline` against the dogfood corpus** to overwrite the provisional values in `perf-budgets.json` for the four `flow.live.*` entries. Closes N-Reviewer-1 and the open Follow-up 6.
2. **Capture the AC33 real-shell screenshot** (30-second human-in-the-loop). Closes N-Reviewer-2 and the QA-discipline expectation.
3. **First-class `Selection` variant for files** — extend the union with `{kind:'file', sessionId, path}` and rip out the `agentId='file:<path>'` prefix overload. Tracked as Dev Follow-up 2; surface to PM if Inspector adds file-rooted ops in a near-term feature.
4. **Real subagent parent inference** — when `parser.rs` lands a `dispatchAncestorId` field on sidechain spans (Dev Follow-up 3), switch `resolveAgentId`. This will fix the under-counting on legacy sidechain sessions.
5. **Per-tile in-flight elapsed-time ticker** (Dev Follow-up 4) — spec § 4.3 calls for "spinner + elapsed time" on the running tool slot. Pattern is already established in `LiveHeaderBar`'s ref-loop; small follow-up ticket.

---

## Sign-off

**APPROVE_WITH_NITS.** Disk truth confirms iter-2 actually fixes B-1 / B-2 / B-3 / B-4. Cited file:lines hold. The test bar is real (50 MB unit test + IPC shadow + route-swap end-to-end). Two nits are scope-bounded follow-ups, not regressions. Lead may proceed to commit + Obsidian digest + ROADMAP advance.

— Reviewer, 2026-04-28
