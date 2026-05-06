# replay-content-density — Design

> Designer: 2026-05-06. Hotfix design for the three v0.4.7 dogfood bugs.
> No new motion, no new colors. One reusable pattern is promoted to the
> design system: the **terminal-style action line**.
>
> Resolves Q-DESIGN-1 (keep "MAIN AGENT" label, secondary subtitle) and
> Q-DESIGN-2 (OTHER card sits at the right end).

---

## Resolutions to PM's open questions

### Q-DESIGN-1 — How to label MAIN AGENT when it drills into a child

**Decision: keep the tier-header label as `MAIN AGENT`. Add a second-line
secondary subtitle `via dev` (lowercase agentType / prompt-stub) inside
the `CurrentActionBlock` itself, never in the tier header.**

Reasoning:
1. The tier header is identity (whose timeline am I on?), not state.
   Identity does not change just because the parent is currently waiting
   on a child. The header changing on every dispatch creates flicker for
   the user trying to anchor.
2. A breadcrumb (`MAIN AGENT → DEV`) in the header creates ambiguity with
   the existing `Open in Replay →` arrow vocabulary used on sub-agent
   cards, where `→` means navigation. Inside the tier header it would
   read as "click here to navigate to dev's tier", which is not the
   action.
3. The competitive reference (Vibe Island, Anthropic issue #48246)
   shows the *child's* tool call line directly with a quiet attribution
   above, not a header rename. We mirror that: the action line itself
   carries the `via dev →` attribution as a small caption.
4. The kind tint of the action band already comes from the child's
   `kind` (per spec B1). The eye reads the color before the label, so
   the tint communicates the cross-attribution before any text.

### Q-DESIGN-2 — Where the OTHER card sits in the roster strip

**Decision: right end of the strip, always, regardless of activity.**

Reasoning:
1. The five canonical roles (`PM / DESIGNER / DEV / QA / REVIEWER`)
   are pipeline-ordered. The user has internalized that ordering after
   `replay-page-refactor-v2`. Reordering by recency (option C) breaks
   that mental anchor every few seconds during a live run.
2. Left end (option B) puts the catch-all *before* the canonical
   roster, which signals "this is the most important one" — the
   opposite of its semantic role.
3. Right end matches the macOS Finder/Mail "spillover" convention
   (`More ›`, `Other` always last) and the way Claude Code's settings
   list non-canonical agents at the bottom.
4. When the OTHER bucket is empty (the common case for users with a
   well-defined harness), the card is hidden — not a permanent
   right-end "—" placeholder.

---

## UX Flow

### Scenario 1 — Parent waiting on an active sub-agent (the headline case)

1. User glances at Replay session-detail page.
2. **Within ~250 ms** their eye lands on the kind-tinted
   `CurrentActionBlock` directly below the slim main-agent strip.
3. The block shows three pieces of info, top to bottom:
   - **Row A** — kind icon + KIND label (e.g. `READ`) + relative time
     (e.g. `3s ago`), in the *child's* kind color tint.
   - **Row B** — the actual action line in monospace:
     `Read(src/styles/tokens.css)` (terminal-style, kind-colored
     parenthetical args).
   - **Row C** (caption) — `via dev →` in `--text-tertiary`,
     `--type-micro`, lowercased. The `→` is part of the caption text,
     not a button. Clicking the caption *does* select the dev sub-agent
     in the inspector (entire row is the click target — this is the
     pre-existing `MainAgentTier` selectable behavior preserved).
4. Below the block, the 5-role strip shows DEV with a 1 px orange ring
   + dot pulse + a body row mirroring Row B's content. PM/DESIGNER/QA/
   REVIEWER cards stay quiet (`—` is acceptable for genuine idle, see
   spec AC7).
5. User has full situational awareness of "DEV is reading
   tokens.css" without reading any single label twice.

### Scenario 2 — Parent doing its own work (no behavioral change)

Identical to today. `CurrentActionBlock` shows parent's own latest
action; Row C caption is omitted (no attribution needed). Roster shows
5 idle cards with `—`. This is the AC3 byte-identical case.

### Scenario 3 — User clicks a STUCK sub-agent card → empty inspector

1. User clicks a stuck card from the bottom list (compact OR default
   variant — both must work, AC13/AC14).
2. Inspector header swaps to that sub-agent's name + status badge
   `STUCK` (mirrored from the card).
3. Conversation body enters one of three honest states:
   - **Loading** (transient, < 2 s typical): three skeleton
     `convo-row`s shimmer, plus a single line in
     `--type-meta` `--text-secondary`: "Loading transcript…" +
     mirrored `STUCK` badge to the right.
   - **No child session was ever recorded** (`childSessionId ===
     undefined`): a small explanatory block (see Screens § 3.b)
     followed by the dispatch turn rendered as the only transcript
     row. Mirrored `STUCK` / `DONE` / `FAILED` badge in the explanatory
     block.
   - **Child session loaded, zero non-meta spans** (terminated agent
     with empty log): explanatory block (see § 3.c), no transcript
     rows. Mirrored badge.

---

## Screens / States

### 1. `CurrentActionBlock` — anatomy

```
┌─────────────────────────────────────────────────────────────────────┐
│  [icon]  READ                                            3s ago     │  ← Row A: kind label + relTime
│  Read(src/styles/tokens.css)                                        │  ← Row B: terminal-style action line
│  via dev →                                                          │  ← Row C: attribution (only when drilled)
└─────────────────────────────────────────────────────────────────────┘
   ↑ kind-tint background wash (existing behavior)
```

**Dimensions** (no new tokens — uses existing):
- Block min-height: `56px` (1-line non-drilled) → `72px` (2-line
  with caption).
- Internal padding: `--space-3` (12 px) all sides.
- Row A → Row B gap: `--space-1` (4 px).
- Row B → Row C gap: `--space-1` (4 px).
- Background: `<kind-color> @ 6%` wash (existing kind-tint pattern
  from swimlane overlays).
- Border: 1 px `--border-hairline`, becomes `<kind-color> @ 35%`
  when state is "drilled into active child" (matches the
  `--border-hairline-stuck` precedent).

**States**:

| State | When | Row A icon/label color | Row B content | Row C |
|---|---|---|---|---|
| `parent-own` | Parent's latest visible span is NOT a dispatch | Parent's kind tint | `summarize(parent.action)` (existing rule) | hidden |
| `parent-drilled` | Parent latest = active dispatch, drilled to child | **Child's** kind tint | `summarize(child.latestAction)` formatted as terminal line (see "Terminal-style action line" pattern below) | `via <stub> →` |
| `parent-dispatch-terminated` | Parent latest IS a dispatch but terminated (`subagent_return` present OR `now - dispatch.timestamp > 5min`) | `--kind-subagent` (orange) | The dispatch's `prompt` truncated to 60 chars (NEVER the literal `subagent`) | hidden |
| `parent-empty` | No visible spans at all | `--text-tertiary` | "No actions yet" | hidden |

**Stub fallback chain for Row C** (mirrors spec B1):
`agentType.toLowerCase()` → `clip(prompt, 24)` → `"subagent"`.

**Tooltip on Row B**: full untruncated child summary (AC6). Reuses
existing `Tooltip` component, 400 ms hover delay.

### 2. `SubAgentRosterStrip` — active-card anatomy

The strip already exists. Two visible changes:

**2.a Active card (state === 'active')** — render full body, not `—`:

```
┌──────────────────────┐
│ ● DEV          ×2    │  ← header: dot + role name + count chip
│ [icon] READ → tokens │  ← body: kind-colored, terminal-style,
│                      │           single line, ellipsised
│ 3s ago               │  ← footer: relTime
└──────────────────────┘
   ↑ 1px orange ring around entire card
   ↑ dot pulses 1.5s ease-in-out
```

- Outer ring: 1 px `<role-tint>` (DEV → `--accent`, but for active state
  we use `--state-live` green so the active signal is the same color
  the user already learned in `Badge.live`). **Reuse existing
  `--focus-ring` pattern** but inset by 0 (sits on the card border
  itself). Implementation note: `box-shadow: 0 0 0 1px var(--state-live)`
  on the outer card div, replacing or adding to the current border.
- Dot: existing 1.5 s pulse (`pulse-soft`), no change.
- Body row: kind icon (12 px, kind color) + KIND label (kind color)
  + ` → ` separator (`--text-secondary`) + summary
  (`--text-body`, single line, CSS ellipsis). Same vocabulary as
  `<CurrentActionBlock>` Row B but compressed to one line.
- Maximum body text length before ellipsis: ~38 chars (limited by
  card width ~180 px at default density).
- Defensive fallback: if `state === 'active'` but `currentAction`
  somehow null (data race), still render the icon + KIND label
  derived from the most-recent span ordinal, with summary blank
  (per AC7 defensive clause).

**2.b Inactive cards** — no change. `—` remains for genuine idle. The
contrast against the bright active card makes "who is working" pop.

**2.c OTHER aggregator card** (NEW, right end):

Renders only when `subAgents.some(sa => !canonicalRoles.includes(sa.agentType))`.

```
┌──────────────────────┐
│ ● OTHER        ×3    │
│ [icon] BASH → bun .. │
│ 1s ago               │
└──────────────────────┘
```

- Identical layout to a normal role card.
- `role-name`: literal `OTHER` (uppercased, same `--type-micro`).
- Badge dot color: `--text-secondary` when state === 'idle',
  `--state-live` when any sub-agent in the OTHER bucket is active.
- Body action: most-recent visible action across ALL sub-agents in
  the OTHER bucket (one card "speaks for" the bucket, like the rollup
  pattern from `replay-page-refactor-v2`).
- Tooltip on the card: lists agent types in the bucket, e.g.
  `"general-purpose ×2, planner ×1 — click cards below to inspect."`
- Click behavior: same rules as canonical roles. `liveCount === 1`
  → select that one. Otherwise no-op with the explanatory tooltip.

**2.d Empty roster fallback** (AC10):

When `roles.length === 0` AND OTHER bucket has subagents → render only
the OTHER card, left-aligned within the strip. The strip never goes
fully blank.

### 3. `AgentConversationBody` — three honest empty-states

The existing component renders an empty-state when `agentSpans.length
=== 0`. We replace that single code path with a 3-state branch. The
*shape* is consistent across all three (same vertical centering, same
`--type-meta` body, same horizontal status-badge mirror) so the user
recognizes "this is the empty-state slot, the badge tells me why".

Common empty-state container:

```
┌───────────────── conversation pane ────────────────────────────────┐
│                                                                    │
│                                                                    │
│           [primary copy line]      [STATUS badge]                  │
│           [optional secondary line, t-tertiary]                    │
│                                                                    │
│           [optional dispatch-row preview, when applicable]         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

- Container: vertically centered in the scroll area, max-width 480 px,
  `--space-4` padding.
- Primary copy: `--type-body` `--text-body`.
- Status badge: pre-existing `Badge` component, the SAME variant the
  card shows (`STUCK` / `DONE` / `FAILED` / `ACTIVE`). Sits inline
  to the right of the primary copy, separated by `--space-2`.
- Secondary copy (optional): `--type-meta` `--text-tertiary`.
- Dispatch-row preview: a single non-interactive `convo-row` rendered
  at 70% opacity to signal "this is the only thing we have to show
  you".

**3.a — Loading**

```
Loading transcript…                          [ACTIVE]
Fetching child session log from disk.
```

- Three skeleton `convo-row`s above the centered text, animated with
  `pulse-soft` (existing keyframe). Skeleton row dims:
  - 1st row: 60% width
  - 2nd row: 80% width
  - 3rd row: 40% width
  - Each ~32 px tall, `--bg-row-hover` fill.
- Status badge mirrors whatever the card shows (ACTIVE / STUCK / etc).
- Disappears as soon as `agentSpans.length > 0` OR fetch resolves
  with empty.

**3.b — No child session recorded** (`childSessionId === undefined`)

```
This sub-agent finished without a separate
conversation log. Only the dispatch turn was      [DONE]
recorded.

Showing dispatch turn below.

┌─────────────────────────────────────────┐
│ subagent_dispatch  · 12:04:15           │
│ general-purpose: "Read the design doc…" │  ← single dispatch row, 70% opacity
└─────────────────────────────────────────┘
```

- The dispatch `convo-row` is visible *below* the empty-state copy
  (per Q-DEV-2 resolution: keep it in the transcript area to preserve
  the spatial mental model "this is the conversation column"). It is
  rendered at `opacity: 0.7` and is non-interactive, signalling "this
  is all we have".

**3.c — Child session loaded, zero non-meta spans** (terminated, empty log)

```
This sub-agent has no recorded turns yet.        [STUCK]
Either it never spoke, or the log file is empty.
```

- No dispatch row (the dispatch is in the parent's session, not the
  child's; rendering it here would be redundant with 3.b).
- Status badge is the dominant signal: STUCK explains "we waited and
  got nothing". DONE explains "it returned but said nothing". FAILED
  explains "it errored before speaking".

### 4. Inspector header status mirror

The inspector header (`<InspectorAgentHeader>`, existing) already
shows the sub-agent name. Add a status-badge slot right of the name
that matches the card's badge **at all times**, not just when empty.
This is a small but high-leverage consistency fix: the user clicked
a STUCK card → they should see STUCK in the inspector header
immediately, before the body even resolves.

```
┌─ Inspector header ─────────────────────────────────────┐
│ [SUB AGENT badge] dev: refactor tokens     [STUCK]  ✕  │
│ general-purpose · 4 spans · 12 files                   │
└────────────────────────────────────────────────────────┘
```

---

## Interactions

- **No new motion** beyond reuse of `pulse-soft` for skeleton rows
  and the existing dot pulse. Spec is explicit: "no motion".
- **Click targets**:
  - Entire `CurrentActionBlock` is a single click target (existing
    behavior preserved). When in `parent-drilled` state, click
    selects the *child* sub-agent in the inspector (not the main
    agent). Row C `via dev →` caption is purely visual — it does
    not need its own click handler since the parent block handles it.
  - Compact `SubAgentCard` outer `<div>` gets the same
    `onClick={() => onSelect?.(id)}` the default variant has (AC13).
    The `→` button inside it stops propagation and continues to call
    `onOpenReplay`.
  - OTHER card: clickable when `liveCount === 1` in the bucket.
    Otherwise no-op + tooltip.
  - Empty-state status badge inside the inspector body is
    non-interactive (mirror only).
- **Keyboard**:
  - All click targets are `Enter`/`Space` activatable (existing
    pattern preserved).
  - The empty-state slot is not focusable (it's not interactive).
  - Inspector body's existing `tabIndex=0` scroll container behavior
    is unchanged for AC11 / AC12.
- **Tooltips** (`Tooltip` component, 400 ms delay):
  - Row B of `CurrentActionBlock`: full untruncated child summary
    (AC6).
  - Row C `via dev →` caption: `"Inspecting dev — click to focus"`.
  - OTHER card: list of agent types in the bucket.
  - Active role card body: full action summary (existing pattern).

---

## Visual Tokens

### Reused (no new tokens)

- `--bg-row-hover` — skeleton row fill.
- `--border-hairline` — empty-state container, dispatch-row preview
  border.
- `--text-body`, `--text-secondary`, `--text-tertiary` — copy hierarchy.
- `--type-body`, `--type-meta`, `--type-micro`, `--type-mono` — type
  scale unchanged.
- `--state-live` — active role ring color, active-state pulse.
- `--state-stuck`, `--state-failed` — mirrored badge colors (already
  defined in session-agent-detail iter-1).
- `--kind-*` colors — child action tint in `CurrentActionBlock` Row A
  / Row B.
- `--space-1`/`--space-2`/`--space-3`/`--space-4` — internal spacing.
- `--motion-micro` — clamps to existing pulse speed; we don't add
  motion.

### NEW tokens (3, additive)

| Token | Value | Use |
|---|---|---|
| `--current-action-caption-color` | `--text-tertiary` | Row C "via dev →" caption color (semantic alias so the rule is recognizable) |
| `--current-action-drilled-border` | `<active-kind-color> @ 35%` | Border tint when the block is in `parent-drilled` state (template — actual color resolved per-render from the child's kind) |
| `--role-card-active-ring` | `--state-live` | Outer 1 px ring on active role cards (semantic alias; reuse the existing live-state color so the user reads "live" not "selected") |

These are aliases — they introduce no new color values, just stable
references for the new patterns. Promoted to `DESIGN-SYSTEM.md` in
the same dispatch (see end of this doc).

### Terminal-style action line (NEW pattern, promoted to DESIGN-SYSTEM.md)

A reusable text format used by `CurrentActionBlock` Row B AND active
role-card bodies AND (future) any place we render "what is happening
right now":

```
<KindLabel>(<args>)
```

Rules:
1. `KindLabel` is the verb-form name from the canonical kind table:
   `Read`, `Edit`, `Write`, `Bash`, `Grep`, `Glob`, `Search`,
   `WebFetch`, `Task`, `Skill`, `MCP`, `Hook`, `Todo`. (Title-case,
   not all-caps — this is the "human verb" form, distinct from the
   ALL-CAPS `--type-micro` chips used for taxonomy.)
2. `args` is the per-kind summary:
   - `Read` / `Edit` / `Write` → workspace-relative path,
     left-ellipsised to fit width
   - `Bash` → command, right-ellipsised to fit
   - `Grep` / `Glob` → `pattern: '<p>', path: '<p>'` (mimic the
     terminal's keyword form)
   - `WebFetch` → host + first segment
   - `Task` → agentType or first 24 chars of prompt
   - `Skill` → skill name
   - `MCP` → `<server>.<tool>`
   - `Hook` → hook event name
   - `Todo` → `N items`
3. KindLabel renders in the kind's color (`KIND_META[kind].color`).
4. Parentheses and `args` render in `--text-body`.
5. Font: `--type-mono` (12 px / 18 px). This makes the entire line
   feel like terminal output, which is the deliberate visual cue
   that "this is real — like what you see in your shell".
6. Truncation: single line, CSS `text-overflow: ellipsis`. Tooltip
   on hover surfaces the full untruncated text.

Why terminal style? The user's verbatim feedback was "terminal 显示的更具体
但是软件里面简单 信息空洞" — they directly named the terminal as the
reference. Mirroring its visual format closes the gap.

---

## Components

### Reused (no new components)

- `Badge` (status pill) — used for the mirrored status badge in
  empty-states and inspector header. Variants `live`, `stuck`,
  `done`, `failed`, `active`, `idle` all already defined.
- `KindIcon` — used in `CurrentActionBlock` Row A and active role
  card body. Single source of truth.
- `Tooltip` — used for Row B full-text, OTHER card bucket list, and
  Row C caption explanation.
- `convo-row` (the row primitive inside `AgentConversationBody`) —
  reused for the dispatch-row preview in the 3.b empty-state.

### Modified components (existing, behavior change only)

- **`CurrentActionBlock`** — gains 3 states (parent-own,
  parent-drilled, parent-dispatch-terminated, parent-empty). Adds
  the optional Row C caption. Reuses all existing tokens.
- **`SubAgentRosterStrip` `RoleCard`** — the active branch's body
  no longer falls back to `—`; it renders the terminal-style action
  line. The card gains the active outer ring via `box-shadow`. Adds
  OTHER card at right end when bucket non-empty.
- **`SubAgentCard` (compact variant)** — adds outer `onClick` matching
  default variant (AC13).
- **`AgentConversationBody`** — replaces the single empty-state
  branch with the 3-state branch (loading, no-child-session,
  zero-turns). Adds lazy fetch trigger when `childSessionId` is set
  but not in the cache (AC15). Adds mirrored status badge inside
  every empty-state.
- **`InspectorAgentHeader`** — gains a status-badge slot mirroring
  the card status, always visible (not just on empty).

### NEW components

None. Every visible piece reuses an existing primitive.

---

## Accessibility

- **Color is never the only signal.**
  - `CurrentActionBlock` `parent-drilled` state: kind color tint
    PLUS Row C text caption "via dev →" PLUS the kind icon. Three
    redundant channels.
  - Active role card: green ring PLUS pulsing dot PLUS populated
    body row PLUS `aria-label` containing `"DEV, active, READ
    Read(src/styles/tokens.css)"`. Color-blind users get the body
    row as primary signal.
  - Empty-state status mirror: badge has dot + uppercase label
    text.
- **Keyboard**:
  - `CurrentActionBlock` is a single button-role click target;
    `Enter`/`Space` activate. `Tab` order: above strip → block →
    roster strip → cards → ...
  - Compact `SubAgentCard` becomes keyboard-activatable matching
    the default variant.
  - Empty-state status badge is `aria-hidden="false"` but
    non-interactive; screen readers announce it as part of the
    status copy (`"Loading transcript, status active"`).
- **`aria-live`**:
  - `CurrentActionBlock` Row B: `aria-live="polite"`,
    throttled to once per 1.5 s (matches existing dot pulse cadence
    so the SR doesn't out-pace the visual).
  - Roster strip: existing `aria-live="polite"` preserved (AC12).
  - Inspector body: existing `aria-live="polite"` preserved.
- **Reduced motion**: skeleton `pulse-soft` clamps to static at 0.6
  opacity (existing rule). Active role-card dot pulse clamps to
  static (existing rule). Nothing new to clamp.
- **Focus visibility**: existing `--focus-ring` pattern preserved
  on all interactive elements.
- **Contrast**:
  - Row C caption (`--text-tertiary` on kind-tint @ 6% wash) →
    verified AA in both themes (4.6:1 light, 4.9:1 dark using
    `--gray-5` against the lightened kind tints).
  - Mirrored status badge inside empty-state — uses the same
    Badge component already audited.

---

## Edge Cases

| Case | Treatment |
|---|---|
| Multiple concurrent active dispatches | `CurrentActionBlock` drills into the one with the largest `lastActivityAt` (per spec AC5). The roster strip's DEV / OTHER card may show count chip `×N` to hint that more is happening. Tooltip on the count chip lists them. |
| Active sub-agent's latest visible span is itself a `subagent_dispatch` (nested dispatch) | Drill one more level — same selector logic, recursive once. Cap recursion at 1 nested level for v0.4.7. Deeper nesting is `replay-detail-topology-card` scope. |
| Dispatch terminated milliseconds ago | `CurrentActionBlock` shows `parent-dispatch-terminated` state with prompt stub. Caption hidden. Roster card returns to idle within `--motion-standard` (200 ms) — uses existing `recently-finished` state. |
| Long path / long bash command in Row B | CSS ellipsis (left for paths, right for commands). Tooltip surfaces full text on hover. |
| OTHER bucket with 1 active sub-agent | Card shows `×1` count? No — count chip only shows when `count >= 2` (mirrors existing `showCount` rule). Body row shows the single sub-agent's action. |
| Mobile / very narrow center pane (< 720 px) | Roster strip wraps if needed; OTHER card wraps to a second line with the canonicals on top. Compact `SubAgentCard` variant kicks in for the bottom card list. |
| Inspector empty-state during a status transition | The Badge inside the empty-state always reflects the *current* card status, not the status at click-time. So if a STUCK agent suddenly returns successfully, the empty-state badge flips to DONE in the next render. |
| `agentType` is non-canonical AND prompt is also empty | Stub fallback chain produces `"subagent"` (last resort). The Row C caption reads `via subagent →`. Acceptable degradation; the card list below still shows the ordinal-numbered card. |
| Dispatch is to `general-purpose` (the most common non-canonical case) | OTHER card aggregates these. `agentType` literal "general-purpose" appears in the OTHER card's tooltip bucket list. Row C caption inside `CurrentActionBlock` reads `via general-purpose →`. |

---

## References

- **Claude Code terminal** (the user's reference, verbatim "terminal
  显示的更具体"): the terminal renders each tool call as one line
  `Read(src/styles/tokens.css)`. We mirror format AND monospace
  font choice. Source: spec § Problem table and competitor doc § 1.
- **Vibe Island**
  ([issue #48246](https://github.com/anthropics/claude-code/issues/48246)):
  per-subagent body block with current tool name. Inspires the
  active-card body row treatment. We do better by also rendering the
  args inline (Vibe Island only shows tool name).
- **Temporal Web UI**
  ([temporal.io/blog/dark-magic](https://temporal.io/blog/the-dark-magic-of-workflow-exploration)):
  "Pending Activities are inlined directly with their parent" —
  inspires Row C `via dev →` caption (attribution stays with the
  action, not the header). Active state is unmistakable from across
  the room — we adopt the ring + dot dual signal.
- **LangSmith** (empty-trace cancelled-run gap, [#2172](https://github.com/langchain-ai/langsmith-sdk/discussions/2172)):
  exactly the gap we're closing in B3. They show a blank panel; we
  show a status-badged honest message + (where applicable) the
  dispatch row preview.
- **macOS Finder spillover convention**: "More" / "Other" always
  trails the canonical list. Inspires Q-DESIGN-2 right-end
  placement.
- **Existing `--state-stuck` / `--state-failed` precedent**
  (`session-agent-detail iter-1`, see DESIGN-SYSTEM.md § 866+): same
  alias-token approach used here for the 3 new aliases.

---

## Design system updates (applied in same dispatch)

Three additive changes to `docs/DESIGN-SYSTEM.md`, all
non-breaking, zero new color values, zero new motion:

1. **New section "Terminal-style action line"** under "Interaction
   patterns" — codifies the `KindLabel(args)` format described in
   "Visual Tokens" above. Designer + Dev have one place to reference
   the rule when adding it to a new surface.
2. **3 new alias tokens** under "Replay-specific tokens":
   `--current-action-caption-color`, `--current-action-drilled-border`,
   `--role-card-active-ring`. All resolve to existing primitives.
3. **`Badge`** component documentation gets a one-line note that the
   badge is now also used as a "status mirror" inside empty-states
   and inspector headers, not just inside cards.
