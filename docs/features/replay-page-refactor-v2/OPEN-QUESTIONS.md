# replay-page-refactor-v2 — OPEN-QUESTIONS

> Owner: PM (initial). Designer / Dev append answers in-place. Lead reads at
> phase boundaries. Do NOT block the pipeline on any of these — make calls
> with the spec defaults and capture the trade-off here.

---

## For Designer

### Q-DESIGN-1 — `CurrentActionBlock` tint formula

The spec suggests `color-mix(in srgb, var(--kind-color) 8%, var(--bg-panel))`
as the per-kind soft background tint. Is 8% enough contrast against
`--bg-panel` for the block to read as visually distinct from the strip
above? Or do we need 12% / 14%?

**Default if unanswered**: ship 8%, capture before/after screenshots in
QA, increase to 12% if the block doesn't pop.

### Q-DESIGN-2 — `recently-finished` transition

When a role card moves from `active` → `recently-finished` and then to
`idle` after 30 s, do we:
- (a) hard-snap at the boundaries (active → finished at t=0; finished →
  idle at t=30), or
- (b) animate a CSS transition over the 30 s window (color fades from
  accent to neutral linearly)?

**Default if unanswered**: hard-snap at t=0 (the moment of finishing
should feel like an event, not a fade), then a 1 s CSS opacity
transition from `recently-finished` → `idle` at t=30.

### Q-DESIGN-3 — Lead card in the roster

Should we add a 6th card for the Lead orchestrator? Pro: completes the
team picture (the user sees Lead is "thinking" between subagent
dispatches). Con: Lead state is harder to derive than subagent state
(Lead lives in the parent session, not the subagent stream we're
already reading); risk of inconsistent or always-active appearance.

**Default if unanswered**: NO Lead card in iter-1. Re-ask after dogfood
of iter-1.

### Q-DESIGN-4 — Active card pulse animation

Spec says "optional pulse animation (Designer call)" for active state.
Pro: communicates liveness without the user staring. Con: motion in the
periphery is distracting; competing with the `CurrentActionBlock`
above which is also dynamic.

**Default if unanswered**: NO pulse on the role card; reserve motion
for `CurrentActionBlock` updates only.

---

## For Dev

### Q-DEV-1 — `.claude/agents/*.md` read mechanism

How does the renderer get the canonical role list?

Options:
- (a) Tauri command `invoke('list_agent_roles')` — reads `.claude/agents/`
  on the Rust side at app startup, returns `Vec<String>`. Most robust,
  picks up new role files without rebuild.
- (b) Build-time bundled JSON — Vite plugin reads at build time, embeds
  array. Simplest, but requires a rebuild to pick up a new agent file.
- (c) Renderer-side `fs` via Tauri allowlist — direct read from the
  webview. Cheap to wire, but couples the renderer to the project root
  layout.

**Default if unanswered**: option (a). It matches the existing
read-on-startup pattern for other harness state.

### Q-DEV-2 — Subagent name → role mapping

Given a subagent dispatched as `Task → <something>`, how do we infer
which of `pm / designer / dev / qa / reviewer` it belongs to?

Candidate sources (Dev to grep parser):
- The subagent's `name` field on the Task span — does it match a role
  exactly? By prefix? By substring?
- A separate metadata field on the span (`role`, `agent_kind`) emitted
  by the harness's tool wrapper?
- The subagent's session metadata (cwd hint, parent's prompt)?

**Default if unanswered**: exact match on the span's `name` field
against the canonical role list (case-insensitive). Subagents whose
name doesn't match any role do NOT light a role card (they still appear
in `<SubAgentCardList>` below).

### Q-DEV-3 — `recently-finished` 30 s timer

Does the 30 s timer live in:
- (a) the selector — `deriveRoleStatus(roles, subAgents, now)` recomputes
  on every `now` tick (existing pattern; pure; deterministic; testable
  by passing different `now` values).
- (b) the component — local `setTimeout(setState, 30000)` per card on
  the active → finished transition.

**Default if unanswered**: option (a). Matches the existing pattern of
all other selectors in the replay store; trivially testable.

### Q-DEV-4 — Selector input shape

`deriveRoleStatus` needs `(roles, subAgents, now)`. Where does it sit?
- New file: `src/replay/selectors/deriveRoleStatus.ts` (consistent with
  the existing selectors directory).
- Returns: `Map<roleName, { state: 'idle' | 'active' | 'recently-finished'
  | 'error', lastTs: number | null, currentAction: { kind, summary } | null,
  activeCount: number }>`.

Spec defers to Dev for exact return shape; the four `data-state` values
are the contract (AC10).

---

## For Lead (cross-feature)

### Q-LEAD-1 — Stacking on `replay-detail-redesign`

`replay-detail-redesign` is in reviewer phase as of this spec's writing
(its `PIPELINE-STATE.json` shows `current_phase: reviewer,
phases.reviewer.status: in_progress`). This iteration assumes that ship
lands first. If the reviewer requests blocking changes that re-shape
`MainAgentStrip` materially, this spec's B3 (removing LAST breadcrumb
from the strip) may need to rebase.

**Default if unanswered**: assume reviewer approves; Designer/Dev work
this iter on top of post-ship code. If reviewer blocks, hold this
iter until the prior ships clean.

---

## Designer resolutions (appended 2026-05-06)

### Q-DESIGN-1 — RESOLVED: tint = `color-mix(in srgb, var(--current-kind-color) 10%, var(--bg-panel))`

**Decision**: 10%, locked across all kinds.

**Rationale**: 8% is sub-perceptible against the strip directly above on
dark mode (ΔE ≈ 4 — "did I imagine that?"). 12% reads as a status semantic
(green = OK / red = bad) and collides with the `--state-*` palette below.
10% gives a calm, perceptible wash (ΔE ≈ 6) without declaring meaning;
the 3 px left accent in the *full* kind color carries the kind identity.
New token: `--kind-tint-current-action` (added to DESIGN-SYSTEM.md).

### Q-DESIGN-2 — RESOLVED: hard-snap into `recently-finished`, hold 28 s, then 2 s linear opacity fade to `idle`

**Decision**: NOT a continuous 30 s fade; NOT a hard snap at t=30. Hybrid.

**Rationale**: A continuous 30 s fade buries the "finishing" event — by
the time the user glances at the card 3 s later it's already 90% faded
to idle visually, even though the role just finished. Hard-snap into
finished at t=0 makes the moment feel like a status event; 28 s steady
state means any glance during the window reads "this just finished";
2 s fade at the boundary keeps the transition out of the way. Selector
owns the state machine (Q-DEV-3 default of selector-based: agreed); CSS
owns only the 2 s `transition-duration`. `prefers-reduced-motion` clamps
the 2 s fade to 1 frame; the state machine timing is preserved so AC13
passes regardless. Cool-down constants captured in DESIGN-SYSTEM.md
(`--agent-cooldown-hold-ms` = 28000, `--agent-cooldown-fade-ms` = 2000).

### Q-DESIGN-3 — RESOLVED: NO Lead card in iter-1

**Decision**: confirms the spec default. 5 cards only (`pm`, `designer`,
`dev`, `qa`, `reviewer`).

**Rationale**: Lead state derivation requires reading the *parent*
session's spans, but the user is currently looking at a *subagent*
session's detail pane. We'd be rendering Lead state from a different
session — a cross-context leak that may misread (is Lead in *this*
session or *another*?). Lead is implicitly always present (orchestrator,
never not running between dispatches), so a card would be permanently
`active` and add no signal. If the user wants Lead status later, it
belongs in the **app chrome** (a header-bar light), not the per-session
detail pane. Strip's grid math leaves room for a 6th card without
re-layout — Lead is a 1-card insertion when/if it ships.

### Q-DESIGN-4 — RESOLVED: NO full-card pulse. The state dot only inherits the existing `Badge.live` 1.5 s `pulse-soft`.

**Decision**: refined default. Reuses an existing keyframe, adds no new
motion budget.

**Rationale**: The `Badge.live` pulse is already a canonical liveness
signal in the design system; reusing it on a 6 px dot inside the role
card adds liveness without inventing new motion. The dot is centered in
the card's identity zone, not a peripheral border-breath that would
compete with the `<CurrentActionBlock>` text updates directly above.
Reduced-motion clamps the dot to static (existing `Badge.live` rule).
Card border / background do NOT animate — only the 6 px dot.
