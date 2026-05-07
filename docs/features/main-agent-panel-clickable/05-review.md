# main-agent-panel-clickable — Review

> Reviewer pass on B1 (MAIN AGENT panel clickable) + B2 (SubAgentTabs WAI-ARIA tablist).
> Generated 2026-05-07. All 4 prior docs read; git diff inspected on
> `src/replay/{MainAgentTier,MainAgentStrip,SubAgentRollup,SubAgentTabs,SubAgentCardList,AgentDetail,store}.tsx?` and `replay.css`.

## Verdict

**APPROVE_WITH_NITS**

Both fixes deliver the spec faithfully. Click-target lifted cleanly to the tier wrapper with a sensible opt-in `sessionId` prop preserving legacy presentational tests. SubAgentTabs is a clean WAI-ARIA-compliant implementation with proper roving tabIndex, manual activation, count merge, per-tab empty copy, and the recovery notice excised from rendered output. Tests, typecheck, and 169 e2e all green; 7 screenshots + 2 videos in place. Two minor code-quality nits and one evidence-precision nit, none blocking.

## Blocking issues

None.

## Non-blocking nits

1. **Dead `useEffect` in `SubAgentTabs.tsx`** (lines 139–141). The hook body is just a comment ("no side effects; selected is derived synchronously above"). Remove the hook entirely — keeping a no-op `useEffect` invites the next reader to wonder what side effect was intended. Tidy-up PR.
2. **Dead Enter/Space branch in tablist-level `onKeyDown`** (`SubAgentTabs.tsx` lines 126–130). The comment says "Fall through here" but the branch has no body and the per-button `onKeyDown` already handles activation. The branch should be deleted (or the per-button handler removed and centralised — the per-button handler is the right call because `preventDefault` on Space needs to happen at the focused element). Pick one; today both exist with one being dead.
3. **CSS comment vs reality** (`replay.css` line ~2099). Comment claims `transition: outline-color` makes width changes "feel instant"; in practice `outline-color` transitions to `--focus-ring` which is the same color in hover/selected states, so no visible animation occurs at all. Either drop the transition (it does nothing today) or transition `outline-width` deliberately. Cosmetic.
4. **AC12 evidence precision**. The "Real Tauri shell hero" referenced for AC12 (`00-tauri-shell-fresh-binary-tabs.png`) shows the new tier chrome rendered in the dev binary, but does NOT capture the post-click selected state with `<AgentConversationBody>` populated for the main agent — that exact state is captured only in the Playwright fixture (`01-b1-main-agent-panel-selected.png`). The contract is verified end-to-end (DOM unit + Playwright + real-shell chrome render), but a follow-up real-shell screenshot of "main agent selected, Inspector showing transcript" would tighten the AC12 evidence per `feedback_real_app_launch_qa`. Non-blocking; the chrome-rendered hero plus Playwright selection hero together cover the spec.
5. **AC10 VoiceOver smoke deferred to Lead** (QA flagged). 30-second manual VO pass on the focused tier panel still owed before declaring AC10 truly closed. Non-blocking; the DOM contract is correct (`role=button`, `aria-label`, `aria-pressed`, `tabIndex=0`) so the SR announcement will be correct by construction.
6. **`onClick={(e) => e.stopPropagation()}` on the strip status badge is defensive (AC8) but the parallel `headerBadge` rendered in the tier header has no such guard.** Today neither has its own onClick so nothing double-fires; if a future overflow menu lands on the header badge, remember to mirror the stopPropagation. Worth a comment in `MainAgentTier.tsx` near the `{headerBadge}` slot.
7. **Esc cascade still resets filter to `null`** (Dev L5, QA-confirmed not user-visible regression). Worth a follow-up to flip Esc target to `'active'` to match the new default — no user complained yet, defer until dogfood signal.
8. **`RollupRecoveryNotice.tsx` orphan file** (Dev L1). Acknowledged; tidy-up PR.

## Spec ↔ Implementation alignment

| Area | Spec | Code | Tests | Screens | Status |
|---|---|---|---|---|---|
| AC1 deep-body click selects main | ✓ | `MainAgentTier.onClick` on the section | unit + e2e | 01 | ✓ |
| AC2 cursor pointer | ✓ | CSS `cursor: pointer` on `[role=button]` | computed-style | 01 | ✓ |
| AC3 1.5 px hover ring `--focus-ring` | ✓ | CSS line ~2104 | visual | 01 | ✓ (visual) |
| AC4 selected = `data-selected="true"` + 2 px ring | ✓ | CSS + tier component | unit | 01 | ✓ |
| AC5 role/tabIndex/aria-label/aria-pressed | ✓ | tier component | unit | — | ✓ |
| AC6 Enter/Space activate, prevent scroll | ✓ | `onKeyDown` w/ preventDefault | unit | — | ✓ |
| AC7 focus ring matches selected ring | ✓ | CSS `:focus-visible` | visual | — | ✓ |
| AC8 inner controls stopPropagation | partial | strip badge: yes; header badge: no (no own onClick today) | unit | — | ✓ defensively |
| AC9 strip role=button removed; testid preserved | ✓ | strip diff confirms | unit | — | ✓ |
| AC10 hidden SR span removed; VO smoke owed | ✓ DOM, owed VO | strip diff removes span | DOM unit | — | ✓ DOM, defer VO |
| AC11 round-trip selection survives `tickAutoFollow` | ✓ | both selectors swap correctly | e2e | — | ✓ |
| AC12 real Tauri hero | partial | chrome-rendered hero only | — | 00 | ✓ + nit |
| AC13 4 tabs in order, no Stuck, no Idle, no chips | ✓ | `SubAgentTabs.TABS` array | unit + e2e | 02–04 | ✓ |
| AC14 Active default first paint | ✓ | `DEFAULT_SUB_AGENT_FILTER='active'` | unit | 02 | ✓ |
| AC15 session-switch resets to `'active'` | ✓ | `setSelectedSessionId` reducer | unit | — | ✓ |
| AC16 counts; Failed = failed + stuck | ✓ | `tabCounts` memo in rollup | unit + e2e | 02–04 | ✓ |
| AC17 WAI-ARIA tabs keyboard manual activation | ✓ | tablist + per-button keydown | unit | — | ✓ |
| AC18 click sets filter; never null via tabs | ✓ | `bucketToFilter('all')→null` is the explicit All path; never an unintentional null | unit | — | ✓ |
| AC19 selected/unselected/disabled visuals | ✓ | CSS sub-agent-tab.* | visual | 02–05 | ✓ |
| AC20 disabled when count=0 except selected & Active | ✓ | `isDisabled` in tabs | unit | — | ✓ |
| AC21 per-tab empty-state copy | ✓ | SubAgentCardList branch | unit | 02 | ✓ |
| AC22 Failed predicate matches stuck | ✓ | `visible` memo in card list | unit + e2e | 03/04 | ✓ |
| AC23 stuck cards retain visual chrome | ✓ | unchanged downstream | e2e | 03/04 | ✓ |
| AC24 RosterStrip filter-independent | ✓ | unchanged | e2e + unit | — | ✓ |
| AC25 RollupRecoveryNotice gone from output | ✓ | removed from rollup JSX | unit | 02 | ✓ |
| AC26 real-fixture hero | ✓ | 02 + 03 | e2e | 02/03 | ✓ |
| AC27 sub-agent card click still works | ✓ | `SubAgentCardList.onSelect` | e2e | — | ✓ |
| AC28 typecheck/test/e2e green | ✓ | 686 unit + 169 e2e | all | — | ✓ |
| AC29 visual baselines (5 of 6, hover deferred) | ✓ minus hover | screenshots 01–05 | visual | 01–05 | ✓ + nit |

## Design system compliance

- All visual values use existing tokens (`--focus-ring`, `--bg-elevated`, `--accent`, `--text-secondary`, `--text-primary`, `--text-tertiary`, `--bg-row-hover`, `--radius-sm`, `--motion-micro`). No raw hex / rgba introduced. Matches Designer's "no new tokens" contract.
- Outline-offset technique correctly used to avoid layout shift on hover/selected swap.
- `prefers-reduced-motion` respected via media query on the tier transition.
- Designer explicitly chose NOT to promote `<SubAgentTabs>` to a system primitive (one usage). Dev honored this; component lives in `src/replay/`. ✓
- `DESIGN-SYSTEM.md` itself is staged in the working tree but not specifically modified for this feature (Designer doc said "only if a genuinely new reusable pattern emerges; one internal use does not yet meet that bar"). Behavior aligns.

## Architecture impact

- The opt-in `sessionId` prop on `<MainAgentTier>` is a clean way to make a presentational component conditionally interactive. Backward compatibility for `sessionDetail.MainAgentTier.test.tsx` preserved.
- Filter→bucket abstraction (`bucketToFilter` / `filterToBucket`) keeps the store API unchanged while introducing the tab vocabulary at the UI layer. Good separation.
- `id="sub-agent-card-list"` + `role="tabpanel"` added to inline variant of card list to satisfy `aria-controls`. Virtualized variant retains `role="list"` (the tablist's `aria-controls` will dangle when the virtualized branch renders >8 cards). Acceptable trade-off; file an issue if a11y audit flags it.
- `DEFAULT_SUB_AGENT_FILTER` constant centralizes the default in store; future flips are one line. Q-DEV-2 properly resolved.
- `RollupRecoveryNotice.tsx` left as orphan file — flagged for tidy-up. No `ARCHITECTURE.md` change required.

## Test quality assessment

- Unit tests for `MainAgentTierClickable` test the contract directly (role, tabIndex, aria-label, deep-child click bubbling, Enter, Space, aria-pressed reactivity, stopPropagation). Real assertions, not coverage filler.
- Store test (`store.subAgentStatusFilter.test.ts`) verified via QA report: default 'active', session-switch reset to 'active', same-id no-op. Matches AC15 contract.
- `agentDetail.escClearsSelection.test.tsx` was correctly updated to defeat the new auto-reset (force-clears filter back to null after `setSelectedSessionId`) so the Esc cascade still exercises the agent-clear branch. Honest fix; the alternative would have been silently broken coverage.
- `SubAgentCardList.test.tsx` got 3 net-new tests (failed-merges-stuck, Active-0 copy, Failed-0 copy). Verified the spec-mandated copy strings appear, not just that the empty container renders.
- e2e spec `tests/e2e/main-agent-panel-clickable.spec.ts` (15 tests) covers AC1/AC4/AC11/AC13/AC14/AC16/AC18/AC22/AC23/AC27. Real DOM contract assertions plus visual screenshots.
- Visual-regression hover baseline (`replay-page-tier-main-hover`) deferred for valid Playwright-on-Tauri-webview brittleness reasons. Defensible.
- VoiceOver smoke explicitly not run (harness limit). DOM contract verified; SR speech is correct by construction.

Honest tests overall — no coverage-padding patterns spotted.

## Recommendations for follow-up

1. **`replay-tabs-cleanup`** — delete the dead `useEffect` and the dead Enter/Space branch in `SubAgentTabs.tsx`; delete `RollupRecoveryNotice.tsx`; either drop the no-op CSS transition or transition the right property.
2. **`replay-esc-cascade-active-default`** — flip Esc-clears-filter target from `null` to `'active'` (matches new default; QA flagged for dogfood signal).
3. **`replay-virtualized-card-list-tabpanel`** — give the virtualized variant `role="tabpanel"` + matching id so the tablist's `aria-controls` resolves consistently across both branches.
4. **`dev-tooling-stale-app-instances`** — QA's B-INV-1: stale `agent-viz.app` instances on disk masking dev-binary changes. Worth a `bun run dev:tauri` script that ejects DMGs and warns about installed `/Applications/agent-viz.app`.
5. **`replay-subagent-status-classifier-fix`** — already in Later; the Failed-merge here is a UX cover. When this lands the Failed badge silently re-balances, no UI change required.
6. **AC12 follow-up screenshot** — capture a real-shell screenshot of "main-agent selected after deep-body click, Inspector showing AgentConversationBody" to fully close AC12 per `feedback_real_app_launch_qa`. Optional polish.
7. **AC10 follow-up VoiceOver smoke** — Lead spends 30 s on Cmd-F5, focuses the tier panel, confirms "Main agent — open conversation in Inspector, button" announcement. Owed before next ship-cluster.
