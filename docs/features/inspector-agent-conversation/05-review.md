# inspector-agent-conversation — Review

> Reviewer: Lead-as-tech-lead. Generated 2026-05-06. Pre-merge gate after
> Dev iter-3 + QA iter-3 final PASS. Inputs: 00→04 docs, source diff,
> the 3 hero PNGs + iter-3 Tauri screenshot.

---

## Verdict

**APPROVE_WITH_NITS** — ship it. The implementation faithfully delivers
all 26 ACs, the design tokens are honored, and the architecture impact
is contained (one new pure selector, one new prop, one shared const
export). The dual-Esc-handler defense-in-depth is documented and
defensible for a P1 hotfix; nits below are non-blocking and tracked as
follow-ups.

## Blocking issues

None.

## Non-blocking nits

1. **N1 — Dual Esc handler is a real (but accepted) duplication.**
   `ReplayShell.tsx` L126-130 and `AgentDetail.tsx` L101-107 both call
   `setSelection(null)` for the agent-clear branch. Dev's note in
   03-tech.md iter-3 §Decisions correctly identifies the non-overlapping
   mount conditions and flags the shared-hook refactor as a follow-up.
   Acceptable for the hotfix. **Recommend** adding a Lead-owned
   ROADMAP entry: "extract `useEscapeAgentClear()` and remove the
   duplicate cascade branch" so the cleanup doesn't drift.

2. **N2 — Iter-2 process miss.** Iter-2 patched the wrong surface
   because Dev did not read App.tsx's mount-conditional routing
   (`centerMode === 'replay' && selectedSessionId ? <AgentDetail/> :
   <ReplayShell/>`) before choosing where to wire the keyboard handler.
   QA's iter-2 re-verification caught it because they ran the real
   user path; the iter-1 unit test passed only because it mounted
   `<ReplayShell>` in isolation. **Lesson** worth capturing in the
   project memory: when wiring a global key handler, grep for ALL
   surfaces that mount the affected chrome and verify on at least
   one e2e path that exercises the user's real route, not just an
   isolated unit mount. Not a code change; a workflow note.

3. **N3 — `chromeless` prop default is `false`, but `<Inspector>` is the
   only consumer.** Dev kept it for "future standalone use" (D2). The
   speculative future use is not on any roadmap entry I can find. YAGNI
   says delete the in-component header outright and drop the prop. Not
   worth a re-roll for this ship; revisit if the AgentDetail-full-window
   view actually lands.

4. **N4 — `agent-convo-jump-pill` is always in the DOM with
   `aria-label="Jump to latest, 0 new turns"` even when invisible.**
   It's `pointer-events: none` via `[data-visible="false"]`, but
   screen readers reading the focusable region will still announce
   the (zero-count) label if `tabIndex` resolves before the
   conditional. Today `tabIndex={pillCount > 0 ? 0 : -1}` mitigates
   this — good — but consider `aria-hidden={pillCount === 0}` for
   defense-in-depth on AT verbosity. Trivial.

5. **N5 — Test honesty in `inspector.AgentConversationBody.test.tsx`
   "shows pill with new-turn count" (L115-142).** The test's own
   inline comment admits the unpinned state is lost on re-mount, so
   the only assertion that survives is `data-count >= 0` which is
   trivially true (it's a `Number()` of a parsed attribute defaulting
   to 0). The pill-count behavior is genuinely tested in `clicking
   the pill scrolls to bottom`, but this case adds zero coverage.
   **Recommend** either (a) deleting the case, or (b) re-writing it
   to drive the state machine via a fresh-mount sequence that
   actually injects spans through the mocked listener after a
   simulated scroll-up — that would meaningfully exercise the pill
   path. Not a ship-blocker because the e2e suite covers
   `data-visible="false"` when pinned.

6. **N6 — Header turn-count flash from 1 → N for sub-agents whose
   child session is fetched lazily** (Known Limitation #1 in 03-tech).
   Dev's reasoning (avoid duplicate IPC) is sound, but if the user
   sees the flash during dogfood it will erode trust in the count.
   Easy follow-up: prefetch the child session's spans on selection.
   Already flagged in §Follow-ups.

7. **N7 — `frontend-design`-style observation, not a bug.** The
   `inspector-agent-header` is 48 px (vs. 44 px before). On the
   smallest sane Tauri window (~ 1280 wide), the +4 px is invisible.
   On a tall window, the +4 px tax is paid even when no agent is
   selected? No — verified L197-237: the alternate `inspector-header`
   path stays at its original chrome. Good split.

## Spec ↔ Implementation alignment

| AC group | Spec (00) | Design (02) | Tech (03) | Tests (QA 04) | Verdict |
|---|---|---|---|---|---|
| Resize B1 (AC1-AC8) | 8 px hit zone, default 560, max 1100, kbd, dblclick | matches; ResizeHandle pattern | implemented L181-196, L111-138; INSPECTOR_WIDTH_LIMITS | e2e + 11 unit cases | aligned |
| Selection wiring B2 (AC9-AC14) | MainAgentStrip / SubAgentCard / RosterStrip + Esc | matches; D1 guard called out | MainAgentStrip L66-73, SubAgentCard onSelect, RosterStrip L48-56, deriveRoleToActiveDispatch | e2e + selectors unit | aligned |
| Conversation B3 (AC15-AC22) | header swap, chromeless body, pinned-only pill | matches §S3 + §I3 anatomy | InspectorAgentHeader L273-376; AgentConversationBody pinned machine L91-145 | unit + e2e for AC15/16/17/19/20 | aligned |
| Span preservation B4 (AC23-AC24) | InspectorBody unchanged | unchanged | InspectorBody untouched in render path L240-248 | source review + unit regression | aligned |
| Cross-cutting (AC25-AC26) | hero screenshots + 60 s no-error | n/a | n/a | 3 hero PNGs + iter-3 Tauri shell shot + 3 s console hygiene window | aligned (60 s strict deferred per QA notes — accepted) |

No drift. `agentviz://` deep-link copy button is gated behind `false &&`
with a comment-by-code waypoint — explicit in 03-tech §Known Limitations
#2 and visible in `Inspector.tsx` L362-372. Honest disclosure.

## Design system compliance

- All new visual surfaces use existing tokens (`--accent`, `--violet`,
  `--border-strong`, `--focus-ring`, `--motion-micro`, `--type-micro`,
  `--radius-pill`, `--shadow-pop`). Spot-checked `inspector.css` for
  hardcoded hex / px values in the new blocks: clean.
- The `IdentityBadge` and `ResizeHandle` patterns drafted in 02-design §6
  are NOT yet promoted into `docs/DESIGN-SYSTEM.md`. Dev correctly
  deferred this to Lead per role boundary (03-tech §Follow-ups bullet 3).
  **Lead action item** outside this review: merge those two entries into
  DESIGN-SYSTEM.md when convenient. Not a Dev re-roll.
- The `+4 px` chrome bump (`--inspector-agent-header-h: 48px`) is a
  feature-local CSS var, not a global token. Correct scoping — it's
  only meaningful for this header shape.

## Architecture impact

- `ARCHITECTURE_PROPOSAL: none` in 03-tech is accurate. Reuses the
  existing `Selection` discriminator's `agent` variant (already in the
  store from earlier features), adds one pure selector colocated with
  siblings, exports `INSPECTOR_WIDTH_LIMITS` for in-codebase reuse,
  and introduces no new persistence or IPC.
- The defense-in-depth Esc handlers (N1) are the only architectural
  smell. Dev's accept-the-cost reasoning is correct for a P1 hotfix
  but should be paid down before another surface mounts the same
  chrome — this kind of duplication invites the next contributor to
  add a third copy somewhere else.
- `INSPECTOR_WIDTH_LIMITS` export pattern is good and worth replicating
  for the inevitable `OVERVIEW_WIDTH_LIMITS` / similar constants
  scattered across other panels.

## Test quality assessment

- **641/641 unit + 17/17 e2e + 2/2 iter-3 e2e.** Wide and green.
- Coverage is real for: resize keyboard semantics (11 cases — meaningful
  individual asserts), store clamp boundaries, badge text, selection
  routing, the D1 auto-follow guard, cascade ordering on AgentDetail.
- The 5-ish e2e specs that drive the real DOM (AC1/2/3/4/5/6/7/8/9/10/14/
  15/16/19/20) are the load-bearing coverage; the unit suite is the
  fast safety net.
- N5 above is the one weak case — replace or delete in a follow-up.
- AC18 (live-append auto-scroll in a real session) is unit-covered but
  not e2e-driven because the mock fixture is static. QA's note in
  §Edge Cases NOT Verified is honest about this; matches the project's
  "real Tauri shell launch is the primary evidence" memory.
- Visual baselines: no `__screenshots__` toHaveScreenshot baselines
  committed. The 3 hero PNGs + iter-3 Tauri shell shot serve as
  manual references. For a UX hotfix that touches widely-rendered
  chrome, consider promoting at least the SUB AGENT header capture to
  a Playwright pixel baseline in the next iter so any future Inspector
  refactor has a regression net. Not a ship-blocker.

## Recommendations for follow-up

(These belong in the Lead's PM intake, not in this feature's diff.)

1. **Roadmap-add: extract `useEscapeAgentClear()`** and consolidate the
   ReplayShell + AgentDetail duplicate cascade branches. ~15 min.
2. **Roadmap-add: `agentviz://` URL scheme + Tauri deep-link handler**,
   then unhide the copy-link button in `<InspectorAgentHeader>`.
   Already flagged by Dev. Block until the URL scheme PR lands.
3. **Roadmap-add: `inspector-conversation-superpowers`** — multi-instance
   roster picker. Already flagged.
4. **Lead action: promote `IdentityBadge` and `ResizeHandle` into
   `docs/DESIGN-SYSTEM.md`** using the entries Designer drafted in
   02-design §6. Not a Dev re-roll.
5. **Memory note: write `feedback_verify_real_user_path.md`** capturing
   the iter-2 lesson — when wiring a global key handler, identify ALL
   mount conditions in App.tsx routing before choosing the surface.
   Same spirit as the existing `feedback_real_app_launch_qa.md`.
6. **Optional: prefetch sub-agent child session on selection** to kill
   the header `1 → N` flash (Known Limitation #1).
7. **Optional: promote one Inspector hero capture to a Playwright
   visual-regression baseline** for future-Inspector-refactor safety.
