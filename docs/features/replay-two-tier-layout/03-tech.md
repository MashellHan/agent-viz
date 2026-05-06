# replay-two-tier-layout — 03-tech

> Owner: Dev. 2026-05-06. Stacks on `replay-page-refactor-v2` (commit
> `cbf4dd3` / `18b8189`). Pure visual restructuring — two new
> presentational wrappers that frame existing components into rounded
> tier panels. **No new IPC, no new selectors, no new store fields.**

---

## Files Changed

### Added

| Path | Purpose |
|---|---|
| `src/replay/MainAgentTier.tsx` | New presentational wrapper. `<section aria-labelledby>` with rounded panel chrome, tier wash background, 3 px accent stripe, and a 28 px tier header row containing the visible "MAIN AGENT" label + status badge (badge passed in via `headerBadge` prop). |
| `src/replay/SubAgentsTier.tsx` | New presentational wrapper. Same shape as `MainAgentTier` with the secondary tier identity (2 px gray accent, sub-agents wash, "SUB-AGENTS" header). Owns `overflow-y: auto` so the per-instance card list scroll boundary moves up to the tier (Q-DEV-1). |
| `tests/sessionDetail.MainAgentTier.test.tsx` | Component tests (6) — testid presence, descendants, header text + badge, header is first child (AC9), `<section aria-labelledby>` semantics, `.tier .main-agent-tier` class hooks. |
| `tests/sessionDetail.SubAgentsTier.test.tsx` | Component tests (6) — equivalent of the above for the sub-agents tier. |

### Modified

| Path | Change |
|---|---|
| `src/replay/AgentDetail.tsx` | Replaced flat sequence (`MainAgentStrip` → `CurrentActionBlock` → `SubAgentRollup` → `RosterStrip` → `agent-detail-cards` div → `SubAgentCardList`) with `<MainAgentTier headerBadge={…}>{strip+block}</MainAgentTier>` then `<SubAgentsTier>{rollup+roster+cardList}</SubAgentsTier>`. The `agent-detail-cards` wrapper div is removed (Q-DEV-1: scroll boundary now lives on `<SubAgentsTier>`). The status badge is computed once in `AgentDetail` (via `deriveSidebarTab`) and rendered inside the tier header. |
| `src/replay/MainAgentStrip.tsx` | New optional prop `insideTier?: boolean`. When true, the in-strip "MAIN AGENT" visible label is replaced by a `<span class="visually-hidden">MAIN AGENT</span>` (Q-DEV-2 resolution: keep AT landmark) and the inline status badge is suppressed (the tier header now carries it — avoids duplicate `data-testid="main-agent-status"` in the DOM). When `insideTier` is omitted (existing tests, isolation contexts), the strip renders unchanged. |
| `src/replay/SubAgentRollup.tsx` | Dropped the leading `<span class="rollup-label">SUB-AGENTS</span>` from the rollup body (the tier header now carries the identity). Drop is unconditional — outside the tier the rollup is no longer used in production composition; existing tests do not assert on the prefix. |
| `src/replay/replay.css` | Added the `.tier`, `.main-agent-tier`, `.sub-agents-tier`, `.tier-header`, `.tier-header-label` rules. Added descendant overrides `.tier .main-agent-strip`, `.tier .sub-agent-rollup`, `.tier .sub-agent-roster-strip { background: transparent; border-bottom: 0 }`. Made the rollup non-sticky inside `.tier` (positioning conflict with tier scroll). Added a `prefers-reduced-transparency` media block that flips both tiers to the flat fallback tokens. Added the `tier-mount-fade` keyframe (opacity-only) gated by `prefers-reduced-motion`. |
| `src/styles/tokens.css` | Added the 8 new tier tokens documented in `DESIGN-SYSTEM.md`: `--bg-tier-main`, `--bg-tier-sub`, `--bg-tier-main-flat`, `--bg-tier-sub-flat`, `--tier-accent-main`, `--tier-accent-sub`, `--tier-padding-block`, `--tier-padding-inline`. The `color-mix` recipes evaluate against the live theme so dark/light parity is automatic. |
| `src/App.css` | Added the `.visually-hidden` utility class (standard recipe — `position:absolute; clip:rect(0,0,0,0); …`). Used by `<MainAgentStrip insideTier>` for the AT-only "MAIN AGENT" landmark. |

---

## Key Decisions

### D1 — Status badge lives in the tier header, not mirrored

The spec AC9 requires `[data-testid="main-agent-status"]` to be a descendant of the tier-header element. Two viable approaches: (a) render the badge in both the tier header and the strip — but then `getByTestId('main-agent-status')` becomes ambiguous and breaks every existing query; (b) move the badge into the tier header and suppress it in the strip when `insideTier`.

Chose (b). `MainAgentStrip` gets a tiny boolean prop `insideTier`. `AgentDetail` computes the badge once (using the same `deriveSidebarTab` selector the strip uses) and passes it as the `headerBadge` prop on `<MainAgentTier>`. The strip's `MainAgentStrip` test (which renders in isolation, no tier) is unaffected — the default `insideTier=false` keeps the badge in the strip.

### D2 — Tier wrappers are pure composition (children-via-props), not hardcoded

`<MainAgentTier>` accepts `children` rather than rendering `MainAgentStrip` + `CurrentActionBlock` internally. Same for `<SubAgentsTier>`. Reasoning:

- Keeps the wrappers true presentation components with zero data dependencies.
- Lets tests render the tier with stub children (no need to wire the full store + selectors just to check chrome).
- Lets a future iteration (`replay-detail-topology-card`) swap the sub-agents tier's contents without touching the wrapper.

### D3 — Scroll boundary moves to `<SubAgentsTier>` (Q-DEV-1 resolved)

The previous `agent-detail-cards` div (with `overflow: auto`) is gone. `<SubAgentsTier>` itself sets `flex: 1 1 auto; min-height: 0; overflow-y: auto`. The header + rollup + roster are inside the same scroll context as the card list — when the user scrolls a long card list, the tier header scrolls with it. Per Q-DESIGN-4 we explicitly chose NOT to make the header sticky in iter-1.

This intentionally removes the `data-testid="agent-detail-cards"` div. No production code or test queries that testid post-`replay-page-refactor-v2`. (Verified via Grep across `src/`, `tests/`, `tests/e2e/`.)

### D4 — `visually-hidden` utility lives in `App.css`, not in a tier-scoped file

The standard a11y recipe is universally useful and should live alongside the global utilities. Added to `App.css` after `.sidebar-tab-count`. Q-DEV-2 retains the `<span class="visually-hidden">MAIN AGENT</span>` inside the strip body for AT continuity.

### D5 — Drop the rollup's "SUB-AGENTS" prefix unconditionally

The rollup is only used inside `<SubAgentsTier>` in production composition. Conditionally hiding the prefix only when nested inside `.tier` would add CSS gymnastics (descendant selector hiding a span) for no measurable benefit. Direct removal keeps the component simpler. Existing rollup tests never asserted on the prefix text — verified zero regressions. If the rollup is ever reused outside a tier, the consumer can reintroduce a label in their own chrome.

### D6 — Tier mount fade is opacity-only, animation gated

Per design §Motion, both tiers fade in together via a 200 ms `tier-mount-fade` keyframe. `@media (prefers-reduced-motion: reduce)` zeroes the animation. This is the only motion this feature introduces.

### D7 — Fallback compaction NOT applied preemptively

Per design §B5 + brief: do not pre-tighten the tier paddings. Ship at 12 px, let QA measure on the real shell at 1440×900, and only compact if the first card overflows. (Future Dev iteration if needed.)

---

## Public API / Component Surface

### `<MainAgentTier>`

```ts
interface Props {
  children: ReactNode;
  /** Live status badge node, lifted up from <MainAgentStrip>. */
  headerBadge?: ReactNode;
}
```

- DOM: `<section class="tier main-agent-tier" data-testid="main-agent-tier" aria-labelledby="main-agent-tier-label">`
  - `<div class="tier-header" data-testid="main-agent-tier-header">`
    - `<span id="main-agent-tier-label" class="tier-header-label t-micro">MAIN AGENT</span>`
    - `{headerBadge}`
  - `{children}`

### `<SubAgentsTier>`

```ts
interface Props {
  children: ReactNode;
}
```

- DOM: `<section class="tier sub-agents-tier" data-testid="sub-agents-tier" aria-labelledby="sub-agents-tier-label">`
  - `<div class="tier-header" data-testid="sub-agents-tier-header">`
    - `<span id="sub-agents-tier-label" class="tier-header-label t-micro">SUB-AGENTS</span>`
  - `{children}`

### `<MainAgentStrip>` — added prop

```ts
interface Props {
  // …existing…
  /** When inside <MainAgentTier>, suppress in-strip label + badge. */
  insideTier?: boolean;
}
```

No other public surface changed. No new IPC, no new store fields, no new selectors.

---

## Tests

| File | What it covers |
|---|---|
| `tests/sessionDetail.MainAgentTier.test.tsx` (NEW, 6 tests) | testid presence; both descendants present; header text + badge (AC9); header is firstElementChild (AC9); `<section aria-labelledby>` resolves to a real element containing "MAIN AGENT"; `.tier` + `.main-agent-tier` class hooks for descendant CSS overrides. |
| `tests/sessionDetail.SubAgentsTier.test.tsx` (NEW, 6 tests) | Equivalent of the above for the sub-agents tier (AC10). |
| `tests/sessionDetail.MainAgentStrip.test.tsx` (UNCHANGED) | Existing 4 tests still pass — strip renders standalone with full label + badge when `insideTier` is omitted. |
| `tests/sessionDetail.SubAgentRollup.test.tsx` (UNCHANGED) | Existing 17 tests still pass — none asserted on the "SUB-AGENTS" prefix. |
| `tests/sessionDetail.AgentDetail.test.tsx` (UNCHANGED) | Existing 3 tests still pass — testid queries (`session-header`, `main-agent-strip`, `sub-agent-rollup`) still resolve through the new tier wrappers. |

**Verification run**: `bun run test` → 598 passed / 1 failed. The 1 failure (`tests/inspector.store.test.ts > inspector width > clamps to [320, 520]`) is **pre-existing** and unrelated to this feature — `INSPECTOR_WIDTH_MAX` was changed from 520 → 600 in a prior unstaged edit on `src/replay/store.ts`. Confirmed by reading the diff (`git diff HEAD -- src/replay/store.ts`).

**Typecheck**: `bun run typecheck` → clean.
**Build**: `bun run build` → succeeds (2426 modules transformed, 1.46 s).

---

## Known Limitations

1. **Tier header is not sticky** when the card list scrolls long inside `<SubAgentsTier>`. Per Q-DESIGN-4 this is intentional for iter-1; the whole tier scrolls together. If users hit it in real usage, follow-up.
2. **Mount fade is unconditional on every render of `<AgentDetail>`** (CSS animation runs once per tier mount). Switching sessions remounts and re-fades. Acceptable for iter-1 — the fade is 200 ms and respects `prefers-reduced-motion`.
3. **No fallback compaction applied** — if QA finds the first card is below the fold at 1440×900, apply the priority-ordered compaction from `02-design.md` § "fallback compaction": (1) tier outer padding 12 → 8 px, (2) main-tier inner gap 8 → 4 px, (3) sub-tier inner gap 8 → 4 px. Total savings 24 px.
4. **Reduced-transparency fallback** sets both tiers to `--gray-2`, with the left accent stripe carrying tier identity. The user can still distinguish tiers via the stripe color/width (3 px blue vs 2 px gray) but the overall wash collapses to neutral. Acceptable per Q-DESIGN resolutions.
5. **Inspector store regression** is pre-existing and out of scope here; flag for QA / next Dev to triage.

---

## Follow-ups

- **Visual-regression baselines** (10 shots enumerated in design §Visual-regression baseline) — QA captures.
- **Real-shell hero screenshot** at 1440×900 dark on a live `/feature` run — primary visual evidence per memory `feedback_real_app_launch_qa`.
- **Sticky tier header** if user requests after dogfooding (Q-DESIGN-4 deferral).
- **Topology card** (`replay-detail-topology-card` in Later) eventually replaces the contents of `<SubAgentsTier>` — the wrapper boundary is the seam.
- **Inspector width clamp test** — separate ticket; pre-existing failure unrelated to this feature.

---

## Open Questions resolution log (Dev-owned)

- **Q-DEV-1** — RESOLVED: scroll lives on `<SubAgentsTier>` itself. The previous `agent-detail-cards` div is removed. Verified no test queries the removed testid.
- **Q-DEV-2** — RESOLVED: `<span class="visually-hidden">MAIN AGENT</span>` retained inside `<MainAgentStrip>` when `insideTier` is true, preserving the AT landmark.
- **Q-DEV-3** — RESOLVED: components live at `src/replay/MainAgentTier.tsx` and `src/replay/SubAgentsTier.tsx`, alongside their inner siblings.
- **Q-DEV-4** — RESOLVED: no testid on the inter-tier gap; QA verifies AC7 via DOM rect math (`getBoundingClientRect()`) on the two tier containers.
