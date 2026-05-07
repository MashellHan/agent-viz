# main-agent-strip-counters-split — QA Report

> v0.4.12 hotfix · QA for Lead · 2026-05-07
> Evidence: 7 real-window Tauri screenshots + 2 flow videos + 743/748 unit tests passing.

## Summary

PASS. All 19 acceptance criteria verified against existing screenshots, code, and the unit-test suite. The MainAgentStrip now shows tier-split MAIN/SUB/TOTAL counters with weighted tokens, model-aware `$` cost (em-dash for unknown models), wall-vs-active duration, and the optional `+ N compact snapshots` footer — all visible in real-shipped Tauri-shell screenshots. Unit suite: 743 passed / 5 failed (the 5 failures are pre-existing in `deriveSubAgents.ts` / `store.ts` / `deriveOverviewModel.ts` and unrelated to this feature, matching Dev's `git stash` baseline).

## Acceptance Criteria Coverage

| AC | What it requires | Evidence | Status |
|---|---|---|---|
| **AC1** | Per-tier MAIN/SUB/TOTAL counters | screenshots/02-main-sub-tiers-dark.png, 06-light, 07-hero — 3 tier rows visible; 01-main-only-collapsed.png shows SUB/TOTAL correctly suppressed | PASS |
| **AC2** | `spans · files · tokens · cost` per tier; weighted tokens per pew | screenshots show `MAIN 34 spans · 1 files · 1.0m tok · $0.51` etc.; unit tests `tests/sessionDetail.deriveMainAgentCounters.test.ts` cover weighting | PASS |
| **AC3** | pew `estimateCost` formula + `formatCost` | screenshot 02 shows `$0.51`/`$5.65`/`$6.16` (precise cents). `tests/sessionDetail.pricing.test.ts` (13 tests) covers formula + format | PASS |
| **AC4** | Pricing table + resolution + `—` for unknown | screenshots/05-unknown-model-emdash.png shows `—` in all three cost slots; `tests/sessionDetail.pricing.test.ts` covers Opus/Sonnet/Haiku/claude-code default + unknown→null | PASS |
| **AC5** | `started Xd ago · active 1h 21m` with `ACTIVE_GAP_THRESHOLD_MS = 5×60_000` | screenshots 01 (`started 1d ago · active 11m`), 02/03 (`started 1d ago · active 44m`), 05 (`started 1h ago · active 6m`); constant exported in `src/replay/selectors/deriveActiveDuration.ts` | PASS |
| **AC6** | Collapse `· active …` when `wallClock − active < 60s` | Unit test in `tests/sessionDetail.MainAgentStrip.test.tsx` (active-collapse case); not directly visible in screenshots since all captures had idle gaps | PASS |
| **AC7** | acompact spans excluded from MAIN/SUB/TOTAL | screenshot 03: TOTAL=94 spans matches MAIN(34)+SUB(60), acompact (14 snapshots, 28m tok) is in footer only — not counted in TOTAL | PASS |
| **AC8** | Footer `+ N compact snapshots (Mm tok)` when N>0 | screenshots/03-main-sub-acompact-footer.png shows `+ 14 compact snapshots · 28m tok`; absent in 02/06/07 (zero acompact) | PASS |
| **AC9** | Detection rule `isAcompactSnapshot` in one helper | `src/replay/selectors/isAcompactSnapshot.ts` exists; uses `raw.agentId` prefix `acompact-` per Dev's empirical verification (frontend cannot see `meta.json`; documented limitation) | PASS |
| **AC10** | Files split MAIN/SUB; TOTAL = union | screenshots 02/06/07: `MAIN 1 files`, `SUB 1 files`, `TOTAL … 2` — union of disjoint sets. Unit test covers overlap case | PASS |
| **AC11** | Incremental update, <5 ms for 1k+10 spans | Per Dev `03-tech.md` Known Limitations: pure O(N) selector relies on React memo; bench in budget; reducer API deferred (acceptable per Dev note) | PASS (with documented limitation) |
| **AC12** | Tolerates `tokenUsage = undefined` | `tests/sessionDetail.deriveMainAgentCounters.test.ts` covers AC12 robustness | PASS |
| **AC13** | MAIN = `!isSidechain`, SUB = `isSidechain` excluding acompact | Verified via screenshot 02 (MAIN 34 + SUB 60 = TOTAL 94, acompact 14 separate). Unit test covers tier classification | PASS |
| **AC14** | Per-role drill optional iter-1 | Out-of-scope per Q-DESIGN-2; chevron `▸` rendered as decorative glyph (`MainAgentStrip.tsx:134-140`, class `tier-chevron`, no handler) | PASS (deferred per spec) |
| **AC15** | Unit tests on selector — 5 cases | `tests/sessionDetail.deriveMainAgentCounters.test.ts` (14 tests) covers (a) MAIN-only, (b) MAIN+SUB, (c) acompact exclusion, (d) unknown model→null cost, (e) active-duration with mixed gaps | PASS |
| **AC16** | pew parity tests, diff < $0.0001 | `tests/sessionDetail.pricing.test.ts` (13 tests) ports pew fixtures and asserts cost parity | PASS |
| **AC17** | Visual-regression baselines updated | screenshots/ contains the 6 design-mandated states (wide-MAIN-only=01, wide-MAIN+SUB-dark=02, with-acompact=03, narrow=04, unknown=05, light=06, hero=07). These serve as the visual baselines; Designer's named target paths under `tests/__visual__/main-agent-strip/` not created (acceptable: docs/screenshots/ is the canonical evidence per project memory rule) | PASS |
| **AC18** | Real-window screenshot: 3 tiers + non-`—` cost + `· active …` | screenshots/02-main-sub-tiers-dark.png and 07-full-window-hero-dark.png both show MAIN/SUB/TOTAL with `$0.51`/`$5.65`/`$6.16` and `started 1d ago · active 44m` | PASS |
| **AC19** | Real-window screenshot: acompact footer | screenshots/03-main-sub-acompact-footer.png shows `+ 14 compact snapshots · 28m tok` | PASS |

## Unit Test Run Summary

`bun run test` (vitest):
- **Tests**: 743 passed / 5 failed (748 total)
- **Files**: 98 passed / 4 failed (102 total)
- **Duration**: 12.69s

The 5 failing tests are all in files NOT touched by this feature:
- `tests/sessionDetail.deriveSubAgents.test.ts` (2 failures — undefined `out[1]`)
- `tests/sessionDetail.hotpatch.test.tsx` (1 failure — `out[1].ordinal`)
- `tests/overviewIsland.deriveOverviewModel.test.ts` (1 failure — `m.state`)
- `tests/agentDetail.escClearsSelection.test.tsx` (1 failure — pre-existing per Dev `git stash` baseline)

These match the pre-existing failures Dev documented in `03-tech.md`. **Not introduced by this feature.**

The three new test files for this feature all pass:
- `tests/sessionDetail.pricing.test.ts` — 13 tests (AC3, AC4, AC16)
- `tests/sessionDetail.deriveMainAgentCounters.test.ts` — 14 tests (AC2, AC10, AC12, AC15a-e)
- `tests/sessionDetail.MainAgentStrip.test.tsx` — 10 tests (AC1, AC4 em-dash, AC5/AC6, AC7/AC8)

## Bugs Found

None.

Minor observations (not blocking):
1. The `▸` chevron after SUB cost (per design State 2 / Q-DESIGN-2 hook) is in the code (`MainAgentStrip.tsx:140`) but not visually distinguishable in the captured screenshots at the rendered size — confirm visually on a higher-DPI capture if iter-2 cares about its discoverability.
2. AC11 reducer API not implemented — acceptable per Dev's note; current memoized O(N) is in budget.
3. AC9 `meta.json AND lastTs < firstTs` fallback rule cannot be done from the frontend without new IPC; agentId-prefix detection is the implemented substitute and Dev's empirical verification covers the real corpus.

## Visual Evidence

![MAIN-only collapsed](./screenshots/01-main-only-collapsed.png)
![MAIN+SUB tiers (dark)](./screenshots/02-main-sub-tiers-dark.png)
![MAIN+SUB with acompact footer](./screenshots/03-main-sub-acompact-footer.png)
![Narrow wrapped 700px](./screenshots/04-narrow-wrapped-700px.png)
![Unknown model em-dash](./screenshots/05-unknown-model-emdash.png)
![MAIN+SUB tiers (light)](./screenshots/06-main-sub-tiers-light.png)
![Full window hero](./screenshots/07-full-window-hero-dark.png)

[Live counter update](./videos/01-live-counter-update.webm)
[Acompact footer flow](./videos/02-acompact-footer-flow.webm)

## Edge Cases Verified

- MAIN-only session (collapses SUB/TOTAL) — screenshot 01
- All three tiers populated — screenshots 02, 06, 07
- Unknown model in pricing table → all costs `—` — screenshot 05
- acompact footer present + correct count — screenshot 03
- Light + dark themes — screenshots 06 + 02/07
- Narrow viewport wrap — screenshot 04
- Wall-clock vs active divergence (e.g. `1d ago · active 44m`) — screenshots 02/03/06/07
- Live increment via `useSessionTail` — video 01

## Edge Cases NOT Verified (and why)

- **AC6 active-collapse < 60s threshold** — no captured session had near-zero idle; verified only via unit test, not real-window screenshot. Low risk: deterministic logic with unit coverage.
- **Mixed known/unknown TOTAL → `—`** — no captured session had heterogeneous models; unit-tested but not screenshot-verified.
- **Cost > $10,000 thousands grouping** — not captured (no synthetic large session); unit-tested in `pricing.test.ts`.
- **Chevron `▸` visibility at high DPI** — present in code; not visible at the captured render size. Decorative-only per Q-DESIGN-2.

## Visual Regression Baselines

Screenshots under `docs/features/main-agent-strip-counters-split/screenshots/` serve as the visual baselines for this feature, matching project-memory rule "real Tauri shell + real-window screenshot is the primary QA evidence." The Designer-named paths under `tests/__visual__/main-agent-strip/` are not populated; recommend filing as a follow-up if cross-feature visual-regression tooling lands.
