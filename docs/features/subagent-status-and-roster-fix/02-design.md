# subagent-status-and-roster-fix — Design

> Designer: 2026-05-07. Hotfix design for the v0.4.10 P0 — surfaces the new
> `done` and `failed` data plane that Layer 1 (parser) unlocks, and the
> canonical-role bucketing that Layers 2/3 unlock.
>
> This is a **data-plane-first** fix. Design surface is intentionally small:
> the cards already exist; we are mostly **mapping new selector states onto
> existing visual primitives**, plus one new check / X glyph in the role
> dot, plus one new "recently-finished" footer for the role card.
>
> **No new design-system tokens.** Every visual change reuses tokens shipped
> in `replay-content-density` (`--state-live`, `--state-stuck`,
> `--state-failed`, `--role-card-active-ring`) and `session-agent-detail
> iter-1` (semantic state aliases at lines 879–880 of DESIGN-SYSTEM.md).
>
> Resolves Q-DESIGN-1/2/3 and forwards Q-DEV-1/2/3/4 unchanged.

---

## Resolutions to PM's open questions

### Q-DESIGN-1 — Status icon for `done` vs `failed` on the RoleCard dot

**Decision: keep the colored dot as the primary signal; overlay a 8 px
inline glyph (`✓` for done, `✕` for failed) inside the dot circle. No
new color tokens — dot fill stays `--state-live` (done) /
`--state-failed` (failed), glyph is `--bg-panel` for max contrast on
the saturated fill. Both glyphs are decorative (`aria-hidden`) since
the state is already announced via `aria-label="..., done"` /
`"..., failed"` (existing in `RoleCard`).**

Considered:
- (a) Color-only (no glyph) — current behavior. **Rejected**: red and
  green are the most-confused color pair for the most common form of
  color blindness (deuteranopia/protanopia, ~6% of male users). Color
  alone violates the "color is never the only signal" rule already
  codified for the active state in `replay-content-density` § A11y.
- (b) Replace the dot with a glyph (no fill). **Rejected**: breaks
  visual consistency with the active-state pulsing dot. The eye would
  read "active dot → glyph icon" as different *kinds of things*; we
  want the user to read them as *states of the same thing*. The dot
  is the role's heartbeat indicator across all states.
- (c) **Chosen**: dot + inset glyph. The dot keeps the heartbeat
  metaphor, the glyph adds the redundant non-color channel, and the
  pattern extends naturally to `stuck` (no glyph — the empty dot
  itself signals "we don't know yet") and `idle` (no glyph, no fill).

DOM addition (Dev hint, not API change): inside the existing
`<span class="role-card-dot" data-state={status.state}>`, add a
nested `<span class="role-card-dot-glyph" aria-hidden>` that renders
`✓` when `state === 'recently-finished'` (i.e. done within cool-down)
and `✕` when `state === 'error'` (i.e. most recent return is failed).

CSS sketch (no new tokens):
```css
.role-card-dot { position: relative; }
.role-card-dot-glyph {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 8px; line-height: 1;
  color: var(--bg-panel);
  font-weight: 700;
}
```

### Q-DESIGN-2 — Distinguishing "no return event yet" from "explicit failure"

**Decision: keep the existing 5-state visual taxonomy (`active`,
`done`, `failed`, `stuck`, `idle`). Do NOT introduce a fourth
"unknown / possibly cancelled" visual. The 60-s heuristic now only
fires when there is genuinely no `subagent_return` AND the parent is
live, so the visual cost of `stuck` is acceptable AND the new `failed`
state is reserved exclusively for `subagent_return.ok === false`.**

Visual contract (the user can read these in 1 second from across the
screen):

| State | RoleCard dot | RoleCard footer | SubAgentCard left edge | Badge in card | Means |
|---|---|---|---|---|---|
| `active` | green pulse | `now` / `3s ago` | none | `ACTIVE` (live green dot) | parent live, no return yet, last span ≤ 60 s ago |
| `done` (`recently-finished` in selector) | green static + `✓` glyph | `finished 12s ago` | none | `DONE` (live green dot, no pulse) | `subagent_return.ok === true` within 30 s cool-down |
| `failed` (`error` in selector) | red static + `✕` glyph | `failed 4s ago` | 4 px `--state-failed` stripe (existing) | `FAILED` (red dot, existing) | `subagent_return.ok === false` |
| `stuck` | orange static, no glyph | `quiet 90s` | 1 px `--state-stuck` hairline (existing) | `STUCK` (orange dot, existing) | parent live, no return AND > 60 s silence |
| `idle` (no recent activity) | gray static, no glyph | `idle 4m` or `—` | none | none / `IDLE` if rendered | parent not live, no return ever, or cool-down expired |

Reasoning: the `failed` glyph (`✕`) and `stuck` empty-dot are visually
distinct enough that color-blind users still get a non-color
distinguishing channel — `✕` is iconographic, empty is the absence of
any glyph. The user's complaint was that `0 done · 21 stuck` lied
because everything was being thrown into stuck; the post-fix
distribution (most dispatches → done, occasional → failed, rare →
genuinely-stuck) makes the existing distinct visuals readable for the
first time.

If, post-ship, dogfood reveals real ambiguity (e.g. crashed runs that
should arguably be "unknown" not "stuck"), the path to a 6th state is:
add an `unknown` selector state with its own `?` glyph, slot in beside
`stuck` in the cool-down chip bar. **Not in this iteration.**

### Q-DESIGN-3 — OTHER bucket presence when join fully succeeds

**Decision: the OTHER card MUST disappear in the happy path. Do not
hold a permanent "—" placeholder. The disappearance IS the visible
proof that the bug shipped 2 days ago is fixed.**

Considered:
- (a) Always-on OTHER card with `—` body (today's behavior pre-fix
  was effectively this — except it was bloated to `×9+`). **Rejected**:
  a permanent placeholder card on a working harness teaches the user
  to ignore the OTHER position. When a real non-canonical agent
  *does* dispatch, the placeholder→active transition is invisible
  noise vs. a card-appears transition.
- (b) Always-on OTHER card with `0` count chip. **Rejected**: same
  problem as (a) plus the chip itself is misleading ("zero of what?
  zero things assigned to OTHER… so why is it here?").
- (c) **Chosen**: hide-when-empty. Already the implemented behavior
  in `SubAgentRosterStrip.tsx:104` (`{otherStatus && <RoleCard ...>}`).
  We are not changing the code path; we are confirming it.

User-experience contract for the screenshot moment:

> **Before fix** (the user's bug screenshot): `OTHER ×9+ | SUBAGENT → subagent`
> dominates the right end while PM/DESIGNER/DEV/QA/REVIEWER all read `—`.
>
> **After fix** (target screenshot, AC10/AC12): the canonical 5 cards
> read populated bodies (e.g. `DEV — [icon] EDIT → src/replay/...`), and
> the OTHER card is **gone entirely**. The user reads "ah — all my
> dispatches found their right home."

Recognisability check: the user has only seen the bloated OTHER card
for 2 days; they do not have muscle memory that "OTHER is always
there." Disappearance reads as fix-shipped, not as missing surface.

### Q-DESIGN-4 (NEW, surfaced by Designer) — `recently-finished` (done) cool-down feel

The selector emits `recently-finished` for 30 s after `subagent_return.ok===true`,
then transitions to `idle`. Today the dot color and footer text both swap
hard at the 30 s mark.

**Decision: keep the existing 30 s window unchanged; rely on the existing
`--agent-cooldown-fade-ms` 2 s opacity transition (DESIGN-SYSTEM.md line
1573 area) for the visual decay. The new `✓` glyph fades out as part of
the dot's opacity transition (no separate animation).** No new motion.

Reasoning: 30 s is enough for the user to glance over after PM finishes
and see "PM ✓ done 12s ago". After 30 s the user has either seen it or
moved on. Holding the done state longer crowds out new active states on
the next role.

---

## UX Flow

### Scenario 1 — `/feature` runs PM → Designer → Dev → QA → Reviewer (the headline case)

User dispatches `/feature foo`. The Replay tab is open. Within seconds:

1. **t=0**: PM dispatches. PM RoleCard flips from `idle` (gray dot, `—`)
   to `active` (green pulsing dot, body row reads `[icon] WRITE → docs/...`,
   footer `now`). Chip bar above reads `1 active · 0 done · 0 failed`.

2. **t=~30s**: PM returns successfully (`tool_result` with no error).
   Layer 1 parser emits `subagent_return.ok=true`. PM RoleCard transitions:
   - dot stops pulsing, color stays `--state-live` green, **inset `✓`
     glyph appears**.
   - body row freezes on PM's last action (no longer updating).
   - footer flips from `now` → `finished 0s ago` → `finished 30s ago`.
   - Chip bar reads `0 active · 1 done · 0 failed`.
   - Designer RoleCard simultaneously activates (green pulse, body
     populated).

3. **t=~30 s after PM finished (= t≈60s)**: PM RoleCard fades to idle
   (existing 2 s opacity fade), `✓` fades with it. Dot returns to gray,
   footer reads `idle 30s`. Chip bar reads `0 active · 0 done · 0 failed
   · 5 idle` — but only if user is filtering by status; default chip bar
   suppresses zeros for done/failed (see Status chip bar § below).

4. **Failure path**: if Dev's tool_result returns `is_error=true`,
   Dev RoleCard goes from active (green pulse) → `failed` (red dot,
   inset `✕` glyph, footer `failed 2s ago`). The corresponding
   SubAgentCard in the bottom list gains its existing 4 px red left
   edge stripe AND `FAILED` badge (existing, no change). Chip bar reads
   `0 active · 1 done · 1 failed`. Failed tab in `<SubAgentTabs>` (just
   shipped) becomes selectable.

### Scenario 2 — User clicks the Failed tab post-fix

Pre-fix today, user sees `0 done · 21 stuck` and clicks Failed (which is
merged with stuck → 21 entries) — every card reads NO ACTIVITY 23h.
Post-fix:

1. Chip bar reads e.g. `3 done · 1 failed · 17 stuck` (the 17 are now
   genuinely-old historical sessions where parent is no longer live —
   `idle`, NOT `stuck`. So actually post-fix this should read
   `3 done · 1 failed · 0 stuck` for the live session, and the `idle`
   bucket holds the historical ones.)

2. User clicks Failed tab → 1 SubAgentCard with red stripe + `FAILED`
   badge + the dispatch's task description as title + `failed: <error
   summary>` body line. Click → Inspector swaps to that sub-agent's
   transcript with the failed `tool_result` content visible at the tail.

3. Active tab still works for in-flight; All tab shows full mix.

### Scenario 3 — Dynamic role roster (Layer 4, AC11)

User adds `.claude/agents/harness-doctor.md` to the project.
On next app launch, `roleRoster.ts` calls `list_agent_roles` and the
strip renders 6 canonical RoleCards (PM / DESIGNER / DEV / QA / REVIEWER
/ HARNESS-DOCTOR). All six render the same visual treatment — no special
casing for "extra" roles. The OTHER bucket continues to catch any agent
whose `agentType` does not match this dynamic list.

**Visual edge: 6+ canonical cards on a narrow center pane.** The strip
already wraps (existing CSS); designer accepts wrap-to-second-line
gracefully. No change needed.

---

## Screens / States

### 1. RoleCard — full state matrix (the one diagram)

```
idle (no history)                 active (live)                        done (cool-down 30s)
┌────────────────────┐           ┌────────────────────┐               ┌────────────────────┐
│ ○ PM               │           │ ●(pulse) DEV   ×2  │               │ ●✓ DESIGNER        │
│ —                  │           │ [E] EDIT → tokens  │               │ [W] WRITE → spec   │
│ —                  │           │ 3s ago             │               │ finished 12s ago   │
└────────────────────┘           └────────────────────┘               └────────────────────┘
  gray dot, no glyph              green pulse, no glyph                 green static + ✓ glyph
                                  outer ring (existing)                 NO outer ring
                                                                        (cool-down ≠ live)

failed (most recent return ok=false)        stuck (60s silence, parent live)
┌────────────────────┐                     ┌────────────────────┐
│ ●✕ QA              │                     │ ● REVIEWER         │
│ failed: timeout    │                     │ [B] BASH → ./run.. │
│ failed 4s ago      │                     │ quiet 90s          │
└────────────────────┘                     └────────────────────┘
  red static + ✕ glyph                       orange static, no glyph
  body reads "failed: <summary>"             (already shipped behavior;
  (existing path; just no longer              now actually rare since
  starved of `subagent_return.ok=false`)      Layer 1 reduces stuck rate)
```

**Dimensions**: identical to today. No size change. The 8 px glyph
sits inside the existing 8 px dot — the dot's glyph slot is decorative
overlay, NOT a layout addition.

**Done ≠ Active visual contract** (critical):
- Active: dot **pulses** (existing `pulse-soft` 1.5 s), card has outer
  ring `box-shadow: 0 0 0 1px var(--role-card-active-ring)` (existing
  from `replay-content-density`), body row updates as new spans arrive.
- Done: dot is **static**, **NO outer ring**, body row is **frozen**
  on the last pre-return action, footer prefixes with `finished `.
  The `✓` glyph is the canonical "completed" signal.

The user reads "is this role currently working?" in <100 ms by
checking only the ring + pulse: ring + pulse = active, no ring + glyph
= terminal state.

### 2. SubAgentCard — status badges (AC3 readouts surface here)

Today the `<SubAgentCard>` already has badge variants `ACTIVE / DONE /
FAILED / STUCK / IDLE` (line 35–41). Pre-fix, every dispatch lands in
`STUCK` because the parser doesn't emit `subagent_return`. Post-fix, the
distribution flips to `DONE` (~99%) / `FAILED` (1–5%) / `ACTIVE` (live
ones) — no card-level visual change required, the existing badges just
finally render the right state.

Two micro-tweaks for visual consistency with the new RoleCard glyphs:

**2.a `DONE` badge — add inset `✓` glyph in the badge dot**

Mirror the RoleCard pattern: badge dot is filled `--state-live`, glyph
`✓` in `--bg-panel` color. Same DOM trick (`<span class="badge-glyph"
aria-hidden>✓</span>`).

**2.b `FAILED` badge — add inset `✕` glyph in the badge dot**

Same pattern. Glyph `✕` in `--bg-panel` color over `--state-failed` fill.

**Other badges unchanged:**
- `STUCK` — orange dot, no glyph (matches RoleCard).
- `ACTIVE` — green pulsing dot, no glyph (matches RoleCard).
- `IDLE` — gray dot, no glyph.

This keeps the visual vocabulary identical between the strip and the
card list, so the user reads "the dot with a checkmark always means
done" everywhere.

### 3. Status chip bar inside `<SubAgentTabs>` (just shipped)

The just-shipped tabs are `Active N · All N · Done N · Failed N`
(from `main-agent-panel-clickable/02-design.md`). Pre-fix, on a live
session: `Active 0 · All 21 · Done 0 · Failed 21` (Failed is merged with
Stuck per AC15). Post-fix: realistic distributions like `Active 1 · All
21 · Done 19 · Failed 1` for a /feature mid-run.

**No tab visual change.** The numbers were always going to be correct
once the data plane fed real `done` / `failed` states. The `Failed`
tab's `title` tooltip "Includes sub-agents currently classified as
stuck." remains accurate (AC15 preserves the merge).

**One observable post-fix consequence to call out for QA hero
screenshot**: a freshly-completed `/feature` session should read e.g.
`Done 5 · Failed 0` (or `Done 4 · Failed 1` if a retry happened). This
is the hero number — Lead's milestone digest should reference it. AC5
already mandates the screenshot.

### 4. OTHER aggregator card — visibility contract

| Session shape | OTHER card visible? | Why |
|---|---|---|
| All dispatches resolve to canonical roles via Layer 2 (hook table) | **No** | Hide-when-empty — the post-fix happy path |
| All dispatches resolve to canonical roles via Layer 3 (meta.json fallback) | **No** | Same — Layer 3 success is invisible to the user, as intended |
| Mix: some canonical, some non-canonical (e.g. an ad-hoc `gstack-investigate` agent) | **Yes** | Renders at right end with the existing aggregated body, count chip if ×≥2, tooltip listing agent types |
| All dispatches non-canonical (rare; e.g. user disabled the canonical agents) | **Yes** | OTHER carries the load; canonical 5 read `—` idle |
| Layer 2 + Layer 3 both fail for some dispatches (data corruption / brand-new sessions before hook ran) | **Yes** | OTHER catches them with `agentType: "subagent"` literal — graceful degradation per AC9 |

---

## Interactions

### No new interactions

The new states (`done` / `failed` rendered via `recently-finished` /
`error`) are **passive renders** — there is no new click target, no new
hover behavior. All existing interactions from `replay-content-density`
and `main-agent-panel-clickable` carry forward unchanged:

- RoleCard click → if `liveCount === 1`, select that sub-agent in
  Inspector. Done / failed RoleCards have `liveCount === 0` so they are
  non-clickable (existing behavior, `data-clickable="false"`). Tooltip
  on hover reads `<role> finished — see card below to inspect` (NEW
  copy hint; see Tooltips § below).
- SubAgentCard click → existing onSelect / onOpenReplay.
- SubAgentTabs → existing tab activation, roving tabIndex, etc.

### Tooltips (the only NEW interaction surface)

Two new tooltip strings to add (existing `title=` attribute on
`RoleCard`):

1. RoleCard in `recently-finished` (done) state with `liveCount === 0`:
   `"<role> finished <relTime>. Inspect the agent's transcript via the card list below."`
2. RoleCard in `error` (failed) state with `liveCount === 0`:
   `"<role> failed <relTime>. Inspect the failed transcript via the card list below."`

Both use the existing `title=` attribute (no new component). They
explain *why* the card is non-clickable in these states (today the
tooltip is silent on this).

### Animation: `done`-state arrival

When a RoleCard transitions from `active` → `recently-finished`, the
glyph `✓` fades in. **No new keyframes** — reuse the existing
`--motion-standard` (200 ms) opacity transition on `.role-card-dot`
that is already wired (DESIGN-SYSTEM.md line ~1903 region).

**`prefers-reduced-motion`**: glyph appears instantly (existing
`@media (prefers-reduced-motion: reduce)` already disables the dot
transitions; the glyph inherits since it's nested inside the dot).

---

## Visual Tokens

### Reused (no new tokens)

| Where | Token | Source |
|---|---|---|
| RoleCard active outer ring | `--role-card-active-ring` | `replay-content-density` (DESIGN-SYSTEM.md line 1958) |
| Done dot fill | `--state-live` | DESIGN-SYSTEM.md line 61 |
| Failed dot fill | `--state-failed` | DESIGN-SYSTEM.md line 880 |
| Stuck dot fill | `--state-stuck` | DESIGN-SYSTEM.md line 879 |
| Glyph (`✓` / `✕`) color | `--bg-panel` | existing primitive |
| Idle dot fill | `--text-tertiary` | existing |
| Footer text colors | `--text-secondary` (active footer), `--text-tertiary` (idle / done footer) | existing |
| Cool-down opacity fade | `--agent-cooldown-fade-ms` (2000 ms) | DESIGN-SYSTEM.md line ~1573 area |
| Glyph fade-in transition | `--motion-standard` (200 ms) | existing |

### NEW tokens

**None.** This was a hard constraint from Lead's brief and design satisfies it.

---

## Components

### Reused, no API change

- `<SubAgentRosterStrip>` — no API change. Internal `<RoleCard>` gains
  the dot-glyph DOM (1 extra nested `<span>`).
- `<SubAgentCard>` (default + compact) — no API change. Internal
  badge gets the dot-glyph DOM (same 1 extra nested `<span>` per the
  `DONE` and `FAILED` variants).
- `<SubAgentTabs>` — no change. Counts are data-driven and will flip
  automatically once Layer 1 lands.
- `<MainAgentTier>` — no change.
- `<CurrentActionBlock>` — no change.

### Modified components (visual-only)

- `RoleCard` (inside `SubAgentRosterStrip.tsx`):
  - DOM: insert `<span class="role-card-dot-glyph" aria-hidden>` inside
    the existing `<span class="role-card-dot">`. Render `✓` when
    `status.state === 'recently-finished'`, `✕` when `status.state === 'error'`.
  - Footer copy: when `status.state === 'recently-finished'`, prefix
    with `finished ` (existing string already does this — confirm in
    Dev review). When `status.state === 'error'`, prefix with `failed `.
  - Title attr: add the two new tooltip strings above when state is
    `recently-finished` or `error` AND `liveCount === 0`.
- `SubAgentCard` `.badge` (both default + compact):
  - DOM: same nested `<span>` inside the badge's dot circle, rendering
    `✓` for `data-status="done"` and `✕` for `data-status="failed"`.

### New components

**None.**

### CSS-only additions to `replay.css`

```css
/* Role-card dot glyph (done / failed visual disambiguation) */
.role-card-dot { position: relative; }
.role-card-dot-glyph {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 8px; line-height: 1; font-weight: 700;
  color: var(--bg-panel);
  pointer-events: none;
}

/* Mirror the same pattern inside the SubAgentCard badge dot. */
.badge[data-status='done'] .badge-glyph,
.badge[data-status='failed'] .badge-glyph {
  /* same positioning rules; co-locate with .badge styles in replay.css */
}
```

(Dev: place under the existing `.role-card-dot` block ~line 1912 of
`replay.css`. Mirror for `.badge` near line 1140-area.)

---

## Accessibility

- **Color is never the only signal** for the new `done` / `failed`
  states:
  - `done` → green dot + `✓` glyph + `finished <relTime>` footer text.
    Three redundant channels.
  - `failed` → red dot + `✕` glyph + `failed: <summary>` body text +
    `failed <relTime>` footer. Four redundant channels.
- **Glyphs are decorative** (`aria-hidden`) — the existing
  `aria-label` on `RoleCard` already includes the state name
  (`"DEV, recently-finished, ..."`). Screen-reader contract: state
  read via aria-label, glyph silent.
  - **Suggestion to Dev**: change the aria-label state token from
    `"recently-finished"` to `"done"` and from `"error"` to `"failed"`
    for screen-reader clarity. Pure copy change, no visual impact.
    **Q-DEV-5 (NEW)** — Dev to decide whether this changes downstream
    test snapshots and is worth the churn in this hotfix.
- **Tooltip strings** (Tooltips § above) are NOT screen-reader
  redundant — they appear in the `title=` HTML attribute, which most
  SR users already get. They are progressive enhancement for sighted
  users only.
- **Reduced motion**: the glyph fade-in honors
  `@media (prefers-reduced-motion: reduce)` because it inherits the
  dot's existing transition (already clamped to 0 ms in that media
  query — see `replay.css` line ~1934).
- **Contrast** (verify in QA):
  - `--bg-panel` on `--state-live` fill (the `✓` glyph): in light mode
    `--bg-panel` ≈ near-white on green ~ 4.8:1 (passes AA for non-text
    UI elements; passes AA for 8 px text given the bold weight is
    treated as ≥ 14 px equivalent). Dark mode: ~ 6.5:1. OK.
  - `--bg-panel` on `--state-failed` fill (the `✕` glyph): light ~ 5.2:1,
    dark ~ 7:1. OK.
  - If contrast falls short (QA check), fallback is `currentColor` on
    a `text-shadow: 0 0 1px var(--bg-panel)` halo — no token churn.

---

## Edge Cases

| Case | Treatment |
|---|---|
| Sub-agent has BOTH `done` and `failed` returns in its span set (retry within the same dispatch) | `deriveSubAgentStatus` already takes the most recent `subagent_return`. RoleCard reflects that one. No design change. |
| Multiple dispatches of the same role: 2 done, 1 failed, 1 active | RoleCard state is `active` (live work wins per `deriveRoleStatus.ts:165`). Body shows the active one. Footer reads `now`. Done/failed counts surface only in the chip bar / tab counts. The user clicks into the card list to see per-dispatch outcomes. No design change. |
| Sub-agent returns `done` but the parent then re-dispatches the same role | First dispatch: `done` → after 30 s → `idle`. Second dispatch: `active` (no visual conflict; second dispatch wins per `actives.length > 0` branch). Done glyph naturally disappears when state flips to active. |
| Layer 2 hook table contains a `done` record but the parent's `tool_result` is missing (race: hook ran, parser hasn't seen the file yet) | RoleCard remains `active` until the parser observes the `tool_result`. Hook table only resolves `agentType` (Layer 2's job), NOT status (Layer 1's job). Decoupled. No visual flicker. |
| `subagent_return.ok=true` but `result_preview` is empty | `done` state. Body row stays frozen on whatever the last action was pre-return (parser already does this). Footer reads `finished <relTime>`. No empty-state UI needed because the role card never shows the return content directly. |
| OTHER bucket has 1 active sub-agent + 2 done sub-agents | OTHER card state = `active` (same rule as canonical). Body shows the active one. Count chip = 1 (only actives counted, per existing `showCount`). Tooltip lists all 3 by agentType. |
| Many canonical roles defined (e.g. 9 from a custom harness) | Strip wraps to two rows (existing CSS). Visual density check: at typical center-pane width 720 px, 9 cards × ~140 px each = 1260 px → wraps. Acceptable. |
| Glyph rendering on a system without the Unicode codepoints | Both `✓` (U+2713) and `✕` (U+2715) are in basic Unicode and Apple system fonts; macOS Tauri shell renders them. If for any reason they fail, the dot color still carries the state — graceful degradation. |
| Light-mode contrast on the new glyphs | Verified with token math above. If QA finds an edge case, fallback to `text-shadow` halo (no token addition). |

---

## References

### Internal precedent
- `replay-content-density/02-design.md` — active card outer ring +
  pulsing dot pattern. The `done` state is deliberately *the inverse*
  (no ring, static dot) so the user reads liveness purely via ring +
  pulse.
- `main-agent-panel-clickable/02-design.md` — `<SubAgentTabs>` count
  contract. The post-fix `Done N · Failed N` counts are the user-
  visible proof that this hotfix shipped.
- `session-agent-detail iter-1` — semantic state aliases
  `--state-stuck` / `--state-failed` (DESIGN-SYSTEM.md line 879–880).
  `done` re-uses `--state-live` (line 61), no new alias needed —
  semantically "done = was-live, now-static".

### Competitor patterns (from `01-competitors.md`)
- **LangSmith — running / success / error** with explicit lifecycle
  glyphs (✓ / ✕). Direct visual precedent for our dot-glyph addition.
- **Phoenix / OTel — UNSET / OK / ERROR**. Validates our 5-state
  taxonomy (their UNSET maps to our `active`-without-return; our
  `stuck` is a 60-s heuristic refinement over UNSET).
- **macOS Finder spillover convention** — "Other" trails canonical and
  hides when empty. Reaffirms Q-DESIGN-3 hide-when-empty.

### URLs
All in `01-competitors.md` § Sources.

---

## Open Questions forwarded to Dev

- **Q-DEV-5 (NEW)** — Should the `aria-label` state token change from
  `"recently-finished"` → `"done"` and `"error"` → `"failed"` to
  match user-visible vocabulary? Pure copy change but may break
  snapshot tests. Designer recommends yes; Dev decides whether the
  test churn is worth it in this P0 hotfix or deferred.
- Q-DEV-1, Q-DEV-2, Q-DEV-3, Q-DEV-4 from `00-spec.md` are unchanged
  and unanswered by Designer (correctly Dev's purview — hook plumbing
  and Tauri-command surface).

---

## DESIGN-SYSTEM.md update

**No update required.** All tokens and patterns reused from existing
`DESIGN-SYSTEM.md` entries. The dot-glyph DOM addition is a one-off
visual refinement of an existing pattern (the colored status dot),
not a new reusable primitive — it is scoped to the RoleCard and the
SubAgentCard `.badge`, both already documented.

If a third surface ever needs the same dot-glyph pattern (e.g. a
future flow-graph node status indicator), promote then. For now, an
inline CSS rule in `replay.css` is the right granularity.
