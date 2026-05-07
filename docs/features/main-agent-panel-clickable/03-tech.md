# main-agent-panel-clickable — 03-tech

> Owner: Dev. Implements 00-spec.md (B1 + B2) per 02-design.md.
> Resolves Q-DEV-1..4 and Q-DEV-5 (Designer follow-up).

---

## Summary

Two surgical UX fixes shipped together on the Replay session-detail
surface (no file overlap with other in-flight features):

- **B1**: lifted the click handler from `<MainAgentStrip>` (36 px header)
  up to `<MainAgentTier>` (the rounded panel chrome) so the entire
  panel — header, strip, current-action body, padding — selects the
  main agent and routes the Inspector. Symmetric with sub-agent card
  click behaviour.
- **B2**: replaced the chip row inside `<SubAgentRollup>` with a
  WAI-ARIA tablist (`<SubAgentTabs>`): **Active · All · Done · Failed**,
  default = Active, manual-activation roving-tabIndex keyboard
  navigation. `stuck` merges into Failed (count + filter). Removed the
  legacy `<RollupRecoveryNotice>` from rendered output. Per-tab
  empty-state copy.

Store changes (already in place from a prior session — verified): the
`subAgentStatusFilter` initial value flips from `null` to `'active'`,
and `setSelectedSessionId` now resets the filter to `'active'` on
session switch (was `null`).

---

## Files Changed

| File | Purpose |
|---|---|
| `src/replay/MainAgentTier.tsx` | Adds `sessionId` prop + interactive role/tabIndex/onClick/onKeyDown/aria-pressed/data-selected; isolates inner `<MainAgentStrip>` from click ownership. Backwards-compatible: when `sessionId` is omitted (legacy isolation tests), tier renders presentational. |
| `src/replay/MainAgentStrip.tsx` | Removed `role="button"`, `tabIndex`, `onClick`, `onKeyDown`, `data-selected`. Removed the visually-hidden "MAIN AGENT" SR landmark span (covered by the tier's `aria-labelledby`). Added defensive `onClick={e => e.stopPropagation()}` on the standalone status badge (AC8 future-proofing). |
| `src/replay/SubAgentTabs.tsx` *(new)* | WAI-ARIA tablist primitive (4 tabs Active/All/Done/Failed). Manual-activation arrow-key navigation, roving-tabIndex, Home/End, Space/Enter. Internal `bucketToFilter` / `filterToBucket` map between tab buckets and store filter values. |
| `src/replay/SubAgentRollup.tsx` | Replaced chip row with `<SubAgentTabs>`. Computes the merged `failed = failed + stuck` count locally. Removed `<RollupRecoveryNotice>` rendering. Trailing `[N total]` chip preserved. |
| `src/replay/SubAgentCardList.tsx` | `'failed'` filter predicate now also matches `'stuck'` (AC22). Per-tab empty-state copy (Active/Done/Failed/cold-start). Card-list wrapper gets `id="sub-agent-card-list"` + `role="tabpanel"` so the tabs' `aria-controls` resolves. |
| `src/replay/AgentDetail.tsx` | Pass `sessionId={session.id}` into `<MainAgentTier>` so the panel becomes interactive in the real app (no other change). |
| `src/replay/replay.css` | Append: tier hover/focus/selected outlines (1.5 px / 1.5 px / 2 px `--focus-ring`, `outline-offset` keeps layout stable, `prefers-reduced-motion` opt-out); tablist + tab styling (transparent reserved underline, filled bg + accent underline on selected, 50% opacity + not-allowed on disabled). |
| `tests/sessionDetail.SubAgentCardList.test.tsx` | +3 tests: failed-merges-stuck filter, Active 0 empty copy, Failed 0 empty copy. |
| `tests/sessionDetail.perSessionFilterReset.test.ts` | Updated for AC15: reset target flips from `null` to `'active'`. |
| `tests/agentDetail.escClearsSelection.test.tsx` | Force-set filter to `null` after `setSelectedSessionId('sess-a')` so the Esc cascade still exercises the agent-clear branch (the new auto-reset to 'active' would otherwise win the cascade). |
| `src/replay/store.ts` *(prior session, verified)* | `DEFAULT_SUB_AGENT_FILTER = 'active'` constant; initial value + session-switch reset both reference the constant. |

---

## Resolutions to Q-DEV

### Q-DEV-1 — Where does the click handler live?

**Decision: directly on `<MainAgentTier>`.**

Rationale: the tier is the natural owner of the panel chrome, the CSS
hover/focus/selected outlines all apply to the same DOM node, and a
wrapper component would have introduced a redundant element with no
semantic gain. The tier's `sessionId` prop is the explicit opt-in to
interactivity (omitting it preserves the legacy presentational
behaviour for isolation tests).

### Q-DEV-2 — `DEFAULT_SUB_AGENT_FILTER` constant?

**Decision: yes — single config constant.**

`store.ts` defines `DEFAULT_SUB_AGENT_FILTER = 'active'` once and
references it from both the initial state and the
`setSelectedSessionId` reset path. Future flips are one-line edits;
tests can import the source of truth.

### Q-DEV-3 — Drop `<RollupRecoveryNotice>` entirely?

**Decision: drop from rendered output (file kept on disk).**

The component is no longer mounted by `<SubAgentRollup>`. The file is
left in `src/replay/RollupRecoveryNotice.tsx` as an orphan export so
the existing import surface doesn't break in case any other consumer
(currently none — verified via grep) ever needed it. Marked as a
follow-up to delete in a tidy-up pass; safer to leave for now and
prune in a separate small PR.

### Q-DEV-4 — `failed` count split or unified?

**Decision: unified `Failed N`** (AC16, Q-DESIGN-3 unified count). The
visual merge is intentional — the underlying classifier bug is tracked
separately as `replay-subagent-status-classifier-fix` and a split
visual would invite "what's the difference?" questions we don't want
users investigating today. The Failed tab carries a `title` tooltip
("Includes sub-agents currently classified as stuck.") for the curious.

### Q-DEV-5 (Designer) — Tabs as a dedicated file?

**Decision: yes — `src/replay/SubAgentTabs.tsx`.**

Keeps `<SubAgentRollup>` thin (now ~50 lines, two memos and the JSX
shell). Lets the test suite target the tablist in isolation. No design
impact either way.

---

## Public API / Component Surface

### `<MainAgentTier>`
```ts
interface Props {
  children: ReactNode;
  headerBadge?: ReactNode;     // unchanged
  sessionId?: string;          // NEW — opt-in interactivity
}
```
DOM contract:
- `<section data-testid="main-agent-tier" class="tier main-agent-tier">`
- When `sessionId` is set: `role="button"`, `tabIndex={0}`,
  `aria-label="Main agent — open conversation in Inspector"`,
  `aria-pressed`, `data-selected`, `data-clickable-host="tier"`.

### `<SubAgentTabs>`
```ts
interface Props {
  counts: { active: number; all: number; done: number; failed: number };
  controls?: string;           // tabpanel id
}
```
- `<div role="tablist" data-testid="sub-agent-tabs">`
- 4 `<button role="tab" data-testid="sub-agent-tab-{active|all|done|failed}">`
- Stores selection via `useReplayStore.subAgentStatusFilter` (mapped
  via `filterToBucket` / `bucketToFilter` exports).

### `<SubAgentCardList>`
- New `id="sub-agent-card-list"` + `role="tabpanel"` on the inline
  variant container so the tablist `aria-controls` link resolves.
  Virtualized variant retains its `role="list"`.
- `'failed'` filter expanded to include `'stuck'`-status records.

### Store (unchanged from prior session, documented here for completeness)
- Initial `subAgentStatusFilter = 'active'`.
- `setSelectedSessionId(id)` resets `subAgentStatusFilter` to
  `'active'` on real id transitions (no-op when unchanged).

---

## Tests

### Net new
- `tests/sessionDetail.MainAgentTierClickable.test.tsx` — *(prior session,
  verified)* role/tabIndex/aria-label, deep-child click selects main
  agent, Enter + Space activate, aria-pressed reflects selection,
  inner `stopPropagation` defeats double-fire.
- `tests/sessionDetail.SubAgentRollup.test.tsx` *(prior session,
  verified)* — 4 tabs in order, Active default, count merge
  (`Failed 2` from raw failed + stuck), All sets filter to null,
  Failed sets filter to 'failed', disabled-tab no-op, Active never
  auto-disabled, ArrowRight roving focus, Enter activation,
  RollupRecoveryNotice gone.
- `tests/store.subAgentStatusFilter.test.ts` *(prior session,
  verified)* — default 'active', session-switch reset to 'active',
  same-id no-op.

### Updated this session
- `tests/sessionDetail.SubAgentCardList.test.tsx` — +3 tests:
  failed-includes-stuck filter (AC22), Active-0 empty copy,
  Failed-0 empty copy (AC21).
- `tests/sessionDetail.perSessionFilterReset.test.ts` — flipped reset
  target null → 'active' (AC15).
- `tests/agentDetail.escClearsSelection.test.tsx` — preserves the
  filter→selection→sessionId cascade by force-clearing the filter
  back to null after `setSelectedSessionId` triggers the new
  auto-reset.

### Coverage
- `bun run typecheck` — clean.
- `bun run test` — 686 tests pass, 0 fail (100 files).
- `bun run build` — clean (tsc + Vite).

---

## Known Limitations

1. **`RollupRecoveryNotice` file lingering**. The file remains in the
   tree as an unused export. Safe to delete; left to avoid scope creep
   in this hotfix. Follow-up: small tidy-up PR.
2. **Stuck classifier bug not fixed**. The Failed-tab merge is a
   surgical UX cover for the underlying
   `deriveSubAgentStatus`'s false-positive stuck classification.
   Tracked separately as `replay-subagent-status-classifier-fix`.
   When that lands, the Failed count will silently re-balance toward
   only real failures + genuine stuck cases — no UI change needed.
3. **No tab keyboard shortcuts** (e.g., 1/2/3/4). Spec out-of-scope.
4. **No animated underline slide** between selected tabs. Static swap;
   spec accepted this as a v0.4.9 trade-off. Designer logged as polish
   follow-up.
5. **Esc cascade still uses `null`** (the All tab) when clearing the
   filter. Pressing Esc with Active selected and a non-empty Active
   list will silently swap to the All view. Not user-visible as a
   regression (no ACs cover Esc behaviour after this ship), but worth
   flagging for QA.

---

## Follow-ups

- Delete `src/replay/RollupRecoveryNotice.tsx` once we confirm no other
  consumer references it (grep shows only the test file does).
- Promote `<SubAgentTabs>` into a system primitive once a second
  feature (Inspector branch picker is a candidate) needs the same
  pattern. Until then, intentional one-off.
- Consider matching the Esc-clears-filter target to `'active'` (the new
  default) rather than `null`, so Esc → "back to triage view" rather
  than Esc → "show everything". Defer until dogfood signal.
- Visual-regression baselines (AC29) are QA's job; new screenshots
  needed: `tier-main-hover`, `tier-main-selected`,
  `rollup-tabs-active`, `rollup-tabs-failed`,
  `rollup-tabs-active-empty`.
