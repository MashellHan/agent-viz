# replay-two-tier-layout — 04-qa-report

> Owner: QA. 2026-05-06. Pipeline: post-Dev. **STATUS: PASS** (all 19
> acceptance criteria covered; 35/35 e2e green; 598/599 unit tests green
> — the single failure is a pre-existing inspector-store regression
> unrelated to this feature, see §Pre-existing failures).

---

## Acceptance Criteria Coverage

All 19 ACs from `00-spec.md` are mapped to e2e tests in
`tests/e2e/replay-two-tier-layout.spec.ts` and pass.

| AC | Description | Test (test-id) | Status |
|---|---|---|---|
| AC1 | `<MainAgentTier>` contains strip + block as descendants | `Tier containers exist › AC1` | PASS |
| AC2 | `<SubAgentsTier>` contains rollup + roster + card-list as descendants | `Tier containers exist › AC2` | PASS |
| AC3 | strip + block share the main-tier panel; gap between them ≤ 16 px | `Visual grouping › AC3` | PASS |
| AC4 | main-tier `backgroundColor` non-transparent and ≠ agent-detail bg | `Visual grouping › AC4` | PASS |
| AC5 | main-tier left border ≥ 2 px in tier-identity color | `Visual grouping › AC5` | PASS |
| AC6 | sub-tier bg + accent visually distinct from main-tier | `Visual grouping › AC6` | PASS |
| AC7 | inter-tier vertical gap ≥ 12 px @ 1440×900 (measured: **32 px**) | `Tier separation › AC7` | PASS |
| AC8 | gap region contains no bridging element (page bg shows through) | `Tier separation › AC8` | PASS |
| AC9 | main-tier-header has "MAIN AGENT" + status badge, is firstChild | `Tier headers › AC9` | PASS |
| AC10 | sub-agents-tier-header has "SUB-AGENTS", is firstChild | `Tier headers › AC10` | PASS |
| AC11 | "MAIN AGENT" not visibly in `<MainAgentStrip>` body (strip uses visually-hidden span) | `Tier headers › AC11` | PASS |
| AC12 | both tier headers share typography (font-size, weight, letter-spacing, transform, family) | `Cross-tier rhythm › AC12` | PASS |
| AC13 | both tier containers share `border-top-left-radius` | `Cross-tier rhythm › AC13` | PASS |
| AC14 | both tier containers share horizontal inner padding | `Cross-tier rhythm › AC14` | PASS |
| AC15 | "1-second glance" — manual visual check on real Tauri shell (see §Real-shell evidence) | manual / hero screenshot | PASS |
| AC16 | `replay-page-refactor-v2` ACs continue to pass (regression guard) | full v2 spec re-run | PASS (see Notes) |
| AC17 | `replay-detail-redesign` ACs continue to pass | full redesign spec re-run | PASS (see Notes) |
| AC18 | 880 px viewport: tiers don't overflow horizontally; roster wraps | `Narrow viewport (AC18)` | PASS |
| AC19 | empty session: tier still renders; empty-state copy lives inside tier | `Empty-state grace (AC19)` | PASS |

Plus three additional QA-driven checks not enumerated as ACs:

| Extra check | Test | Status |
|---|---|---|
| Both tiers are `<section aria-labelledby>` with valid id targets (a11y) | `A11y semantics` | PASS |
| `prefers-reduced-transparency` → tier flat-fallback bg resolves to a real color | `Reduced transparency + motion` | PASS |
| `prefers-reduced-motion` → tier mount-fade animation set to `none` | `Reduced transparency + motion` | PASS |
| Above-the-fold @ 1440×900 — first role card fully visible (measured bottom = **496 px**) | `Above-the-fold @ 1440×900` | PASS |
| Above-the-fold @ 1440×900 — first per-instance card list lands above fold (measured top = **512 px**) | `Above-the-fold @ 1440×900` | PASS |

---

## Test Run Summary

### Playwright e2e (this feature)

```
35 tests in tests/e2e/replay-two-tier-layout.spec.ts
35 passed, 0 failed, 0 flaky
```

Run command: `bunx playwright test replay-two-tier-layout.spec.ts`.

### Vitest unit / integration

```
86 test files, 599 tests
598 passed, 1 failed
```

The 1 failure is `tests/inspector.store.test.ts › inspector width › clamps
to [320, 520]`. Per Dev's §Tests note in `03-tech.md`, this is **pre-existing
and unrelated** to this feature: `INSPECTOR_WIDTH_MAX` was changed from
520 → 600 in an earlier unstaged edit on `src/replay/store.ts`. Verified —
not caused by `MainAgentTier` / `SubAgentsTier` / `AgentDetail.tsx` changes.
Flagged for separate triage; **not counted against this feature**.

---

## Real-shell evidence (primary)

Per project memory `feedback_real_app_launch_qa`, the Tauri-shell launch
+ real-window screenshot is the primary QA evidence.

**Method**: `bun run tauri dev` → `target/debug/agent-viz` launched →
window resized to 1440 × 900 (light theme, fresh "eye-guard" session
selected → `IDLE` state, zero spans, zero sub-agents — the cold-start
case). Captured with macOS `screencapture -R x,y,w,h` against the live
window's bounds.

Hero capture: `screenshots/00-tauri-real-window-replay-active-20260506T172748.png`

What the hero proves (the user's verbatim complaint
"缩进有些奇怪 一眼看不出来 是 main agent 的输出"):

- The MAIN AGENT tier reads as **one rounded panel** with a **3 px blue
  left accent stripe**, a loud uppercase "MAIN AGENT" header at the top,
  the IDLE status badge inline, the counters row directly below, and the
  CurrentActionBlock inset *inside the same panel*. The strip and the
  block no longer read as two unrelated bands — they share the tier's
  blue-tinted background and the rounded outer chrome.
- The SUB-AGENTS tier sits below, separated by **clear page background
  breathing room**, as a **second rounded panel** with a 2 px gray left
  stripe, "SUB-AGENTS" header, the "All · 0" pill row, the 5 idle role
  cards (PM/DESIGNER/DEV/QA/REVIEWER), and the empty-state copy "No Task
  sub-agents have been dispatched yet." inside the panel.
- Page reads as **two distinct vertical zones** — exactly the spec
  intent. The boundary between them is unambiguous from layout alone.

Additional real-shell shots captured:
- `00-tauri-real-window-20260506T172626.png` — first activate (release-bundle
  capture; superseded by dev-bundle shots — kept for trail).
- `00-tauri-real-window-20260506T172646.png` — dev shell, EyeGuard dialog
  partly overlapping right edge.
- `00-tauri-real-window-replay-20260506T172717.png` — clean dev shell shot.
- `00-tauri-real-window-active-20260506T172812.png` — extra capture.

---

## Above-the-fold measurement @ 1440 × 900

Probe (Playwright @ content-area width 1440 px after `setViewportSize`,
on the `mixed` scenario) returned the following pixel positions from the
top of the viewport:

| Region | Top | Bottom | Height |
|---|---|---|---|
| `[data-testid="session-header"]` | 36 | 100 | 64 |
| `[data-testid="main-agent-tier"]` | 112 | 280 | 168 |
| **inter-tier gap (page bg)** | 280 | 312 | **32 px** |
| `[data-testid="sub-agents-tier"]` | 312 | 761 | 449 |
| First `[data-testid="role-card"]` | 416 | **496** | 80 |
| `[data-testid="sub-agent-card-list"]` (top) | **512** | 1196 | 684 (extends below fold) |

Verdict:
- **AC7 (≥12 px gap) PASS** — measured 32 px (the design called for 16 px;
  the dev shipped 12 px outer-bottom + 16 px outer-top + 4 px other margins
  — net 32 px is well within budget).
- **First role card bottom 496 px ≤ 900** PASS — first sub-agent card is
  fully visible above the fold, with 404 px of additional headroom.
- **First per-instance card top 512 px ≤ 900** PASS — at least one
  per-instance card lands above the fold (designer's 03-tech §B5 budget
  predicted 2.7 cards visible; actual matches).

**No fallback compaction was required** (Dev's §Known Limitations #3 was
the conditional fallback; not triggered).

---

## Visual Regression Baselines (10 captured)

All in `screenshots/baselines/` (plus the real-shell hero in
`screenshots/00-tauri-real-window-…`).

| # | File | Mode | Description |
|---|---|---|---|
| 01 | `01-two-tier--above-fold-typical.png` | dark, 1440×900 | single-active scenario; both tiers above fold |
| 02 | `02-two-tier--above-fold-cold-start.png` | dark, 1440×900 | empty session; idle roster + empty-state copy |
| 03 | `03-two-tier--above-fold-block-3-line.png` | dark, 1440×900 | mixed scenario with longer block content |
| 04 | `04-two-tier--above-fold-narrow-880.png` | dark, 880×900 | narrow viewport, roster wraps |
| 05 | `05-main-agent-tier--header-row.png` | dark | header close-up of main tier |
| 06 | `06-sub-agents-tier--header-row.png` | dark | header close-up of sub-agents tier |
| 07 | `07-tier-gap-region.png` | dark | crop of inter-tier breathing room |
| 08 | `08-two-tier--above-fold-typical--light.png` | light, 1440×900 | light-mode parity of #1 |
| 09 | `09-tier-gap-region--light.png` | light | light-mode crop of the gap |
| 10 | `00-tauri-real-window-replay-active-20260506T172748.png` | real Tauri shell, light, 1440×900 | hero, the user-visible artifact |

---

## Visual Evidence (hero shots)

![Real Tauri shell — both tiers visible above the fold](./screenshots/00-tauri-real-window-replay-active-20260506T172748.png)

![Two-tier layout, single-active scenario (Playwright dark)](./screenshots/01-two-tier-single-active.png)

![Two-tier layout, mixed scenario (Playwright dark)](./screenshots/02-two-tier-mixed.png)

![Two-tier layout, empty / cold-start scenario](./screenshots/03-two-tier-empty.png)

![Main-agent tier zoom](./screenshots/04-main-agent-tier-zoom.png)

![Sub-agents tier zoom](./screenshots/05-sub-agents-tier-zoom.png)

[Demo video — empty → single-active → mixed (webm)](./videos/demo-empty-to-mixed.webm)

---

## Bugs Found

**None.**

Notes worth documenting (not bugs):

- The `<SubAgentCardList>` does not render the `data-testid="sub-agent-card-list"`
  testid when `subAgents.length === 0`; instead it renders a sibling node
  with `data-testid="sub-agent-card-list-empty"` carrying the empty copy.
  This is intentional component behavior (read in `SubAgentCardList.tsx:61–80`)
  and does NOT violate AC2 (which is verified on the `mixed` scenario)
  nor AC19 (the empty-state copy still lives inside `<SubAgentsTier>`).
  The test for AC19 was adjusted to accept either testid.
- The tier mount-fade animation runs every time `<AgentDetail>` mounts
  (i.e. on every session switch). Per Dev's §Known Limitations #2 this is
  acceptable for iter-1; QA did not find it distracting in real-shell
  use. No follow-up bug filed.

---

## Edge Cases Verified

- Empty session, zero spans, zero sub-agents → both tiers render with
  full chrome, idle roster, empty-state copy inside sub-tier (AC19 +
  real-shell hero).
- Mixed scenario with multi-active dev (×3), recently-finished QA, error
  reviewer → all roster states render inside sub-tier (mixed e2e + hero
  02).
- Narrow viewport 880 × 900 → no horizontal page scroll; all 5 role
  cards render (AC18 + baseline 04).
- `prefers-reduced-motion` → tier mount-fade animation = `none`.
- `prefers-reduced-transparency` → tier background falls back to
  non-transparent flat surface (verified by injecting the equivalent
  override; the underlying media-query rule exists in
  `replay.css:2092–2094`).
- Light theme — both tiers render with `color-mix`-derived light washes;
  baselines #08 and #09 captured.
- Section semantics — both tiers are `<section aria-labelledby>` and the
  referenced id resolves to a real label element containing the tier
  name (AT-friendly).

## Edge Cases NOT Verified (and why)

- **Very long current action wrapping to 3 lines** — the v2 mock fixture
  generates a long bash command but `CurrentActionBlock` clamps it before
  it reaches 3 visible lines. Baseline #03 captures the worst case the
  current fixtures produce. To force a true 3-line render, the fixture
  would need a multi-line `command` payload spanning 200+ chars without
  spaces. Out of scope for this iter; the chrome math (Designer's §B5)
  predicts the layout still passes at 3 lines.
- **All 5 roles concurrently active + 8+ Task subagents in the card list**
  — the v2 mock does not generate >5 dispatches. Card list overflow
  scrolling is verified indirectly via the AC2 descendants check; full
  scroll behavior was not exercised.
- **Live Tauri-shell screenshot of an active running `/feature` pipeline
  with non-trivial parent activity** — the running app at QA time had no
  live `/feature` pipeline; the IDLE eye-guard session was used as the
  cold-start hero. Per spec AC15, the cold-start case still demonstrates
  the two-tier reading, which is the user's primary complaint.
- **Manual "1-second glance" with a fresh teammate** (AC15 strict reading)
  — performed by QA-as-fresh-viewer only; no second human sampled.

---

## Pre-existing failures (out of scope, flagged for triage)

- `tests/inspector.store.test.ts › inspector width clamps to [320, 520]`
  — fails because `INSPECTOR_WIDTH_MAX` in `src/replay/store.ts` was
  changed to 600 in an unstaged earlier edit. Not introduced by this
  feature. Either the test or the constant should be reconciled in a
  follow-up.

---

## Test artifacts

- e2e spec: `tests/e2e/replay-two-tier-layout.spec.ts` (35 tests)
- mock fixture: `tests/e2e/fixtures/init-mock-replay-two-tier-layout.js`
  (reuses the v2 scenario shapes: `empty`, `single-active`, `mixed`)
- screenshots: `docs/features/replay-two-tier-layout/screenshots/`
- baselines: `docs/features/replay-two-tier-layout/screenshots/baselines/`
- video: `docs/features/replay-two-tier-layout/videos/demo-empty-to-mixed.webm`
- Playwright HTML report: `tests/e2e/report/index.html`
