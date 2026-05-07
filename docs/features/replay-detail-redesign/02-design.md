# replay-detail-redesign — 02-design

> Owner: Designer. 2026-05-06.
> Source spec: `00-spec.md`. Competitive synthesis: `01-competitors.md`.
> Design system reference: `/Users/mengxionghan/workspace/agent-viz/docs/DESIGN-SYSTEM.md`
> (sections: `AgentDetail`, `SessionHeader`, `MainAgentStrip`, `SubAgentRollup`,
> `SubAgentCard`, `KindFilterChip`, `Badge`, motion + spacing tokens).
>
> Scope: tighten the existing `AgentDetail` composition. No new component
> families. Two existing components shrink (`MainAgentStrip` from 72 px → 48 px,
> `SubAgentRollup` keeps 40 px but gains an "All" pill + recovery affordance);
> one new micro-component (`RollupRecoveryNotice`); one new badge variant
> (`Badge.last-action`).

---

## North-star recap (from competitor synthesis)

GitHub Actions' "always-show-all-jobs sidebar" + Linear's parent-page inline
list + LangSmith's status-dot vocabulary. Translated to our shell:

- **Header** = intent (one place, the prompt as a title).
- **Strip** = main agent telemetry + last-action breadcrumb (the live
  cockpit signal — the differentiator).
- **Rollup** = filter, with `All` as the structural default that no click
  can leave empty.
- **List** = the hero; renders the topology by default.

---

## Information hierarchy

```
┌──────────────────────────────────────────────────────────────────┐
│ SessionHeader                                              56 px │   ← was 64; tightened
│   ├─ row 1  ‹title — derived prompt› ‹status Badge› ‹Open in IDE›│
│   └─ row 2  ‹cwd · branch · duration · model · 12.4k in/3.1k out›│
├──────────────────────────────────────────────────────────────────┤
│ MainAgentStrip                                             48 px │   ← was 72; prompt body removed
│   single row:                                                    │
│   [MAIN AGENT] [Badge] · 142 spans · 9 files · 12.4k tok ·       │
│   started 4m ago      —      last: ⌥ Bash → npm test · 12s ago   │
├──────────────────────────────────────────────────────────────────┤
│ SubAgentRollup                                             40 px │   ← height unchanged; +All pill, +recovery
│ [SUB-AGENTS]  ⟦ All · 9 ⟧  ⟦ 0 active ⟧ ⟦ 0 done ⟧ ⟦ 0 failed ⟧  │
│                ⟦ 9 stuck ⟧                            ⋯ 0 idle ▸ │
│   (when filter goes empty + total>0:)                            │
│   ── No sub-agents are active right now.   [ Show all ] ─────    │
├──────────────────────────────────────────────────────────────────┤
│ SubAgentCardList — the hero                              fills ↧ │
│   • all 9 cards visible by default                               │
│   • virtualized at >8 (unchanged token: 156 px estimated card h) │
├──────────────────────────────────────────────────────────────────┤
│ FilesTouchedPanel                              collapsed-default │
│ ActivityMiniStrip                                          40 px │
└──────────────────────────────────────────────────────────────────┘

Cumulative chrome above first card: 56 + 48 + 40 = 144 px
                            (vs today's ~210 px — saves 66 px / 7% of 900h)
```

---

## Q-DESIGN resolutions

### Q-DESIGN-1 — counter set in `MainAgentStrip` → **`spans · files · tokens · started <relTime>`**

Rationale:
- These four are the canonical "cost + freshness" tuple already shown by
  `SessionHeader`'s row 2 (tokens) and the existing `SubAgentCard` counters
  (spans, files). Reusing the vocabulary keeps the user's eye trained on
  one set of nouns.
- `messages · tools` was the alternative. Rejected because:
  - "Messages" duplicates the title (the prompt *is* the message); too
    self-referential.
  - "Tools" is already implicit in the per-span counts in `ActivityMiniStrip`
    and the per-card counters; surfacing it again here is noise.
- "Duration" was rejected as a replacement for "started <relTime>" because:
  - For a *live* main agent the duration is "the present — keeps growing";
    a relative anchor (`started 4m ago`) reads as a fact, not a ticking
    clock that competes with the live-edge marker on `ActivityMiniStrip`.
  - For an ended agent we already render duration in `SessionHeader` row 2.
    Re-stating it 48 px below is the exact failure-mode this redesign exists
    to fix.

Final shape (left → right, separator = ` · ` in `--text-tertiary`):

```
[ MAIN AGENT ] [ status Badge ]   142 spans · 9 files · 12.4k tok · started 4m ago
                                     ↑ deriveCounters(spans)        ↑ relTime(session.startedAt)
```

Tokens (already present): counter numerals `--type-meta` `--text-body`;
labels `--type-meta` `--text-secondary`; separator `--text-tertiary`.
Numeral changes pulse via `--motion-micro` opacity step on the changed
glyph only (matches the rule established for `SessionHeader`).

### Q-DESIGN-2 — "All" pill visual treatment → **same chip body as bucket pills, with neutral semantic, default-active**

Decision: render `All` as a real `KindFilterChip`-shaped pill (`--radius-pill`,
`--type-micro`, same height as the bucket chips). Three reasons:

1. **Structural parity, semantic distinction.** `All` is a real selection,
   not the absence of one — same shape says "this is one of the things you
   can pick." A text-only "no filter" treatment hides the affordance and
   reproduces the original bug (the user couldn't tell the active filter
   was active).
2. **Default-active is the cold-start signal.** Because `All` is selected
   on every cold start (AC6), it must look obviously selected, identically
   to how a bucket pill looks when picked. Same chip = same selected-state
   recipe (`--accent-soft` fill + 1 px `--accent` border).
3. **Count-as-total reinforces the hero.** The chip reads `All · N` where
   `N === subAgents.length`. The `· N` mirrors the `0 active` / `9 stuck`
   pattern, making the rollup self-consistent.

Visual recipe (states, all under existing tokens):

| State                 | Fill              | Border (1 px)            | Label color           | Dot |
|-----------------------|-------------------|--------------------------|-----------------------|-----|
| `All` selected (cold) | `--accent-soft`   | `--accent`               | `--text-primary`      | none — `All` has no color identity |
| `All` unselected      | `--bg-panel`      | `--border-hairline`      | `--text-secondary`    | none |
| Bucket selected       | `--accent-soft`   | `--accent`               | `--text-primary`      | dot in bucket color |
| Bucket unselected     | `--bg-panel`      | `--border-hairline`      | `--text-body`         | dot in bucket color |

- `All` is intentionally **dot-less** (no leading status dot) to signal
  "no status filter applied." The absence is the meaning — and it's read
  as absence only in contrast with the four neighbours that *do* have dots.
- Order, left → right: `All · N` | `N active` | `N done` | `N failed` |
  `N stuck` | (overflow) `⋯ N idle ▸`. `All` first matches the user's
  reading direction and the "default-pressed" affordance lives where the
  eye lands.
- Width: `All · 9` is ~52 px; bucket chips ~76 px (`9 stuck`). `All` is
  visibly the smallest, reinforcing "lighter / unfiltered" without a
  separate type treatment.

`data-testid="rollup-all"`, `aria-pressed={subAgentStatusFilter === null}`,
`aria-label="Show all sub-agents"`. Keyboard: `Tab`-reachable like every
other chip; `Enter` / `Space` toggles to `null`.

### Q-DESIGN-3 — last-action breadcrumb format → **`last: <KindIcon> <kind> → <summary> · <relTime>`**

Final format (single line, `--type-meta`, `--text-secondary`; `last:`
prefix in `--text-tertiary` `--type-micro` uppercase):

```
LAST   [icon] Bash → npm run typecheck · 12s ago
LAST   [icon] Task → research-agent       · 4s ago
LAST   [icon] Edit → src/replay/MainAgentStrip.tsx · 38s ago
LAST   [icon] WebFetch → langchain.com/docs/…  · 1m ago
```

- **Separator inside the breadcrumb is `→`** (single ASCII arrow,
  rendered via the `→` glyph already in our font stack — verified in
  `--font-sans` SF Pro Text). Rationale: `→` carries causal direction
  ("kind acted on summary"); `·` is reserved as the *list* separator
  in the metadata row above and would collide visually if used here.
- **Separator before relTime is ` · `** (the same neutral middot used by
  the counter row, `--text-tertiary`).
- **Tense** = bare noun phrase (no past participle, no "ran"/"called"). The
  word "last:" already supplies the tense; doubling it (`last: ran Bash`)
  reads as breadcrumbed prose, which is what we're avoiding.
- **`KindIcon` 14 px** in the canonical kind color (e.g. Bash =
  `--text-primary`, Edit = `--accent`, Task/sub-agent dispatch =
  `--kind-subagent`, MCP = `--kind-mcp`, Skill = `--kind-skill`,
  Hook = `--kind-hook`). Reuses the design-system mapping; no new colors.
- **Truncation rule for `<summary>`**: the breadcrumb shares a flex row
  with the counter cluster. The summary occupies the right-flex space and
  ellipsises with CSS `text-overflow: ellipsis; min-width: 0;` so it
  never pushes `relTime` off-screen. Hover tooltip (existing `Tooltip`
  component, 400 ms delay) shows the full untruncated summary + the
  span's wallClock + duration.
- **Summary derivation** (Dev contract):
  - `bash` → first 60 chars of the command argv, normalised whitespace,
    leading `$` stripped.
  - `file_edit` / `file_write` → workspace-relative path, left-ellipsised
    (`…/replay/MainAgentStrip.tsx`).
  - `file_read`, `grep`, `glob` → same as edit; left-ellipsised path or
    pattern.
  - `subagent_dispatch` → child agent type (`research-agent`) or session
    title fallback.
  - `mcp_tool_call` → `<server>.<tool>` (`linear.create_issue`).
  - `skill_invoke` → skill name (`gstack-design-review`).
  - `web_fetch` / `web_search` → host + leftmost path segment, ellipsised.
  - `assistant_text` / `user_message` → first 60 chars of text, single
    line.
  - `unknown` / `tool_other` → kind label only, no summary glyph after `→`.
- **No-data state**: when the session has zero spans (cold session / pre-
  first-tool), the breadcrumb collapses to `LAST   —` in `--text-tertiary`.
- **Recency rule**: `last` selector picks the span with `max(timestamp)`
  whose kind is in the *renderable set* (= everything except
  `assistant_thinking`, `unknown`, and meta `user_message`s). This matches
  the user's mental model of "the last thing the agent visibly did."

---

## Empty-state copy + visuals

### `total === 0` (session has no sub-agents at all)

Renders inside `SubAgentCardList` (replaces the card grid). Uses the
existing `EmptyState` component (`--type-display` headline, `--type-body`
`--text-secondary` body, `--text-tertiary` 24 px hero icon).

```
              ┌──────────────────────┐
              │     [git-branch]     │  ← 24 px Lucide, --text-tertiary
              │                      │
              │  No sub-agents yet   │  ← --type-display, --text-primary
              │                      │
              │  When the main agent │  ← --type-body, --text-secondary
              │  dispatches a Task,  │
              │  it will appear here.│
              └──────────────────────┘
```

- Icon = `git-branch` (canonical sub-agent icon from the design system).
- Centered horizontally; vertical position = `padding-top: --space-7`
  (48 px) so it sits in the visual upper-third, not floating in dead
  centre — matches the Linear pattern (don't use the user's screen as a
  meditation app).
- The rollup above renders only the `All · 0` chip when `total === 0`
  (no bucket chips, no `⋯ idle`), so the eye flows: rollup says zero,
  empty-state explains why and what unblocks it.

### Filter resolves to 0, total > 0 (auto-recovery — see next section)

Does *not* render the empty state. Renders the `RollupRecoveryNotice`
inside the rollup, then auto-clears the filter so the cards reappear.
The list is never empty for more than `--motion-standard` (200 ms).

---

## Filter pill treatment + auto-recovery affordance

### Steady state (cold-start, `All` selected)

```
SUB-AGENTS   [ All · 9 ]  [ 0 active ]  [ 0 done ]  [ 0 failed ]  [ 9 stuck ]    ⋯ 0 idle ▸
              ████████      ─────────    ────────    ──────────    ──────────
              ↑ accent-soft fill, accent border, --text-primary
```

Heights, paddings, dots, and selected-state recipe = identical to the
existing `KindFilterChip` recipe documented in DESIGN-SYSTEM.md. Bucket
dot colors:

| Bucket  | Dot color           |
|---------|---------------------|
| active  | `--state-live`      |
| done    | `--state-ended`     |
| failed  | `--state-error`     |
| stuck   | `--state-error` (hollow ring, 1.5 px) — distinguishes "failed by exit" from "failed by silence" without inventing a new color |

The `stuck` hollow-ring is the only iteration on existing chip visuals;
it ships as a `data-bucket="stuck"` selector in CSS, not a new token.

### Recovery — filter empty, total > 0

When the user clicks `0 active` and the bucket count is 0 *and* total > 0:

```
SUB-AGENTS   [ All · 9 ]  [ 0 active*]  [ 0 done ]  [ 0 failed ]  [ 9 stuck ]
                            └──┐
                               ▼
   ┌───────────────────────────────────────────────────────────────┐
   │  No sub-agents are active right now.       [ Show all ]       │  ← 32 px notice
   └───────────────────────────────────────────────────────────────┘
```

`RollupRecoveryNotice` (NEW micro-component):

- 32 px tall, full rollup-width, sits *below* the chip row inside the
  same sticky container. Adds 32 px to the rollup zone for the duration
  of the notice (rollup zone goes 40 → 72 px), pushing the card list
  down by exactly that amount. `position: relative;` — does not overlap
  cards.
- Background `--bg-panel`, top hairline `--border-hairline`. No accent
  fill — this is an inline notice, not a banner.
- Body text `--type-meta` `--text-secondary`, copy:
  > **`No sub-agents are <bucket> right now.`**  *(left, flex-1)*
  >
  > **`[ Show all ]`** — pill button, 24 px h, `--accent-soft` fill,
  > `--accent` border 1 px, label `--type-micro` `--text-primary`,
  > right-aligned with 12 px right inset.
- `data-testid="rollup-empty-recovery"` on the notice container; the
  button gets `data-testid="rollup-empty-recovery-cta"`.
- Copy variants (one per bucket; `<bucket>` slot becomes the lowercase
  human label):
  - `No sub-agents are active right now.` → "Show all" resets to null.
  - `No sub-agents are done right now.`
  - `No sub-agents have failed right now.` ← copy fix: "have failed"
    reads truer than "are failed."
  - `No sub-agents are stuck right now.`
  - `No sub-agents are idle right now.` ← only reachable via the idle
    overflow path.
- Trailing `right now` is **load-bearing**. It tells the user "this is a
  live state, not a permanent shape." Without it, the notice reads as a
  feature limitation.

### Auto-recovery interaction model

Two converging paths:

1. **Implicit (preferred)**: 200 ms after the notice mounts (one
   `--motion-standard` beat), the filter resets to `null` automatically.
   The notice fades out (`--motion-standard` opacity), the chip row
   re-derives, the cards animate in. The user sees a brief "Oh — there's
   nothing in that bucket; the page just showed me everything" beat.
2. **Explicit**: clicking `[ Show all ]` cancels the implicit timer and
   resets immediately. Same end state.

Why both? The implicit path solves the "user clicked, walked away, came
back to an empty page" failure mode (the original bug, exactly). The
explicit button gives keyboard users (`Tab` → `Enter`) and screen-reader
users a deterministic affordance.

`prefers-reduced-motion`: implicit reset still fires at 200 ms, but the
fade clamps to 1 frame — the layout reflow is the meaning, not the
animation.

`aria-live="polite"` on the notice container. The recovery announcement
is throttled to once per 2 s (matches the swimlane policy).

### Per-session reset (AC7)

When `selectedSessionId` changes, `subAgentStatusFilter` resets to
`null`. From a UX perspective: the user perceives this as "every session
opens to All, just like every list view in macOS opens to its default
sort." There is no visual treatment for the reset itself — it's a
correctness invariant, not a transition to celebrate.

Locus is Dev's call (`Q-DEV-RESET-FILTER`). Either the store reducer or
the `<AgentDetail>` mount effect satisfies the observable contract.
Designer preference (non-blocking): store reducer, because it makes the
behavior survive component remounts and code-splits.

---

## Interactions

### Mouse

- Hover any rollup chip → `--bg-row-hover` fill applied to chip body
  (`--motion-micro`).
- Hover counter numeral in `MainAgentStrip` → `Tooltip` after 400 ms with
  `<count> <noun> · derived from <selector>` for trust-debugging
  (`142 spans · counted from session.spans`).
- Hover `last: …` breadcrumb → `Tooltip` with full summary + span
  `wallClock` + duration ms.
- Click `MainAgentStrip` body (anywhere not a chip / link) → deep-link
  to `⌘1` Animated Flow at `frame=N-1` (existing behavior preserved).
- Click `[ Show all ]` → reset filter, dismiss notice immediately.

### Keyboard

- `Tab` order inside `AgentDetail`:
  `SessionHeader` actions → `MainAgentStrip` (focusable region, single
  stop, `Enter` triggers the deep-link) → `SubAgentRollup` chips
  (`All` first, then buckets, then idle overflow if present, then the
  recovery CTA when present) → `SubAgentCardList` cards → `FilesTouchedPanel`.
- `Esc` cascade (extending the existing rule):
  1. If `RollupRecoveryNotice` is visible → dismiss it + reset filter.
  2. Else if a non-null filter is active → clear filter (back to `All`).
  3. Else if a card is selected → deselect.
  4. Else → blur to sidebar.
- `f` continues to focus `FilesTouchedPanel` (unchanged).
- Selected session change (`↑`/`↓` in sidebar) implicitly resets filter
  via the store reducer; no key needed.

### Motion

- Strip shrink (72 → 48 px on this redesign's deploy): one-time visual,
  no per-render animation. CSS height change on first paint.
- `MainAgentStrip` numeral pulse on counter change: `--motion-micro`
  opacity step (only the changed glyph, not the whole row).
- Rollup chip selected ↔ unselected: `--motion-micro` border-color +
  background-color transitions.
- `RollupRecoveryNotice` enter: 1 frame layout, no slide. Exit:
  `--motion-standard` opacity fade (then 1 frame layout collapse).
  Reduced-motion clamps both to 1 frame.
- Card list re-population after auto-recovery: existing virtualizer
  fade-in (no change).

---

## Visual tokens

All tokens already exist in `DESIGN-SYSTEM.md`. The redesign introduces
**zero new color, type, spacing, or motion tokens**. Reuse map:

### `MainAgentStrip` (revised)

| Slot                           | Token                                       |
|--------------------------------|---------------------------------------------|
| Container background           | `--bg-panel`                                |
| Container border               | 1 px `--border-hairline`, `--radius-lg`     |
| Container height               | 48 px (existing `--lane-h-default`)         |
| Padding                        | `--space-3` 12 px horizontal, `--space-2` 8 px vertical |
| `MAIN AGENT` label             | `--type-micro` uppercase, `--text-secondary`|
| Status `Badge`                 | unchanged (existing variants)               |
| Counter numerals               | `--type-meta` `--text-body`                 |
| Counter unit labels            | `--type-meta` `--text-secondary`            |
| Counter separators ` · `       | `--text-tertiary`                           |
| `LAST` micro-label             | `--type-micro` uppercase, `--text-tertiary` |
| Breadcrumb kind label + arrow  | `--type-meta` in canonical kind color       |
| Breadcrumb summary             | `--type-meta` `--text-secondary`            |
| Breadcrumb relTime             | `--type-meta` `--text-tertiary`             |
| Breadcrumb `KindIcon` size     | 14 px (canonical inline-with-text size)     |

### `SubAgentRollup` (revised)

| Slot                                      | Token                                  |
|-------------------------------------------|----------------------------------------|
| Container height                          | 40 px (unchanged)                      |
| Container background                      | `--bg-panel`                           |
| Sticky-position                           | unchanged                              |
| `SUB-AGENTS` label                        | `--type-micro` uppercase, `--text-secondary` |
| `All` chip selected fill                  | `--accent-soft`                        |
| `All` chip selected border                | 1 px `--accent`                        |
| `All` chip selected label                 | `--text-primary`, `--type-micro`       |
| `All` chip unselected fill                | `--bg-panel`                           |
| `All` chip unselected border              | 1 px `--border-hairline`               |
| `All` chip unselected label               | `--text-secondary`, `--type-micro`     |
| `All` chip radius                         | `--radius-pill`                        |
| `All` chip horizontal padding             | `--space-2` 8 px L+R                   |
| Chip-to-chip gap                          | `--space-2` 8 px (unchanged)           |
| Bucket chip recipe                        | unchanged from current `KindFilterChip`|
| Bucket dot — `stuck`                      | `--state-error` hollow ring, 1.5 px stroke |

### `RollupRecoveryNotice` (NEW micro-component, no new tokens)

| Slot                       | Token                                           |
|----------------------------|-------------------------------------------------|
| Container height           | 32 px                                           |
| Container background       | `--bg-panel`                                    |
| Top hairline               | 1 px `--border-hairline`                        |
| Padding                    | `--space-3` 12 px horizontal                    |
| Body text                  | `--type-meta` `--text-secondary`                |
| `[ Show all ]` button height | 24 px                                         |
| `[ Show all ]` fill        | `--accent-soft`                                 |
| `[ Show all ]` border      | 1 px `--accent`                                 |
| `[ Show all ]` label       | `--type-micro` `--text-primary`                 |
| `[ Show all ]` radius      | `--radius-pill`                                 |
| Focus ring                 | 2 px `--focus-ring` outset (existing rule)      |

---

## Components

### Reused (from existing design system)

- `AgentDetail` (composition) — unchanged shape; sub-children resize.
- `SessionHeader` — unchanged behavior; height verified at 56 px.
- `Badge` — unchanged variants (`live` / `idle` / `ended` / `stuck` / `failed`).
- `KindIcon` — used in the breadcrumb at 14 px.
- `KindFilterChip` recipe — adopted by all rollup chips including `All`.
- `EmptyState` — used for `total === 0` empty grid.
- `Tooltip` — used on counter numerals + breadcrumb summary.
- `KbdHint` — used in any future shortcut surfacing (no change here).

### Modified

- **`MainAgentStrip`**:
  - Height 72 → 48 px.
  - Removes the second body row (`main-agent-intent`).
  - Replaces it with: counter cluster (left) + `LAST` breadcrumb (right,
    flex-1, ellipsises).
  - `data-testid="main-agent-strip"` retained.
  - New child `data-testid`s: `main-agent-counters`, `main-agent-last-action`.

- **`SubAgentRollup`**:
  - Adds the leading `All` chip with `data-testid="rollup-all"`.
  - Adds the inline `RollupRecoveryNotice` mounted conditionally.
  - Bucket chips visually unchanged.
  - `aria-pressed="true"` on `All` when `subAgentStatusFilter === null`.

### New (1 small component)

- **`RollupRecoveryNotice`** — see "Auto-recovery affordance" above.
  Lives inside `<SubAgentRollup>`; not exported beyond `replay/`. Pure
  presentational; receives `bucket: Bucket | 'idle'` and `onShowAll: () => void`.

### Existing components NOT touched

- `SubAgentCard` (and `SubAgentCardCompact`).
- `FilesTouchedPanel`.
- `ActivityMiniStrip`.
- All Flow / Replay / Swimlane surfaces.

---

## Accessibility

- **Color-blind safety**: bucket discrimination relies on the existing
  state palette (live = green, error = red, ended = gray) **and** the
  text label inside the chip (`9 stuck`, `0 active`). Stuck chip's
  hollow-ring dot adds a shape channel against `failed`'s solid dot.
- **Contrast**: all token combos used here are pre-verified WCAG AA in
  both themes (per the design system's audit notes). The `[ Show all ]`
  pill on `--bg-panel` is the only new chrome — `--accent-soft` fill +
  `--accent` border + `--text-primary` label gives ≥ 4.6:1 in both themes
  (already verified for `KindFilterChip` selected state).
- **Keyboard reachability**: every interactive element is `Tab`-stopped
  (chips, recovery CTA, deep-link region on the strip). `Enter` /
  `Space` activates. No focus traps.
- **Focus visibility**: `--focus-ring` 2 px outset on chips and CTA,
  inset on the strip's deep-link region (matches existing `Lane` focus
  rule).
- **`aria-pressed`** on every chip reflects the filter state truthfully.
  Screen readers announce `"Show all sub-agents, pressed"` on cold-start.
- **`aria-live="polite"`** on `RollupRecoveryNotice` and on the counter
  cluster (throttled to 2 s, mirroring the established rule). Avoids
  hostile rapid announcements when subagents arrive in bursts.
- **Tooltip semantics**: `Tooltip` already provides `aria-describedby`
  wiring; we reuse it for breadcrumb summaries (the visible text is
  truncated; the full summary lives in the tooltip + `aria-label`).
- **Reduced motion**: all transitions clamp to 1 frame; pulses replaced
  with static state changes. Recovery still auto-resets at 200 ms — the
  layout change is the meaning.
- **Hit targets**: chips are 28 px tall × ≥ 52 px wide (≥ 1456 px²) —
  comfortably above the 44×44 trackpad target after density adjustment
  for desktop pointer input.

---

## Edge cases (visual responses)

| Case                                                  | Visual response                                                                    |
|-------------------------------------------------------|------------------------------------------------------------------------------------|
| `total === 0`                                         | Rollup shows only `All · 0`. No bucket chips. No idle overflow. List shows `EmptyState` per copy above. |
| `total > 0`, all in one bucket (the user's case)      | Rollup shows `All · 9` (selected) + four bucket chips with their counts (`0 · 0 · 0 · 9`). List shows all 9. |
| User clicks a 0-count bucket                          | `RollupRecoveryNotice` appears under the chip row; auto-resets filter at 200 ms; cards reappear. |
| Subagent count drops to 0 *while* a bucket is active  | Same recovery flow fires reactively (filter→0 trigger is on the derived count, not the click). |
| New session selected                                  | Filter resets to `All` (no visible animation); counters reset; breadcrumb re-derives. |
| Cold session, no spans yet                            | Counters render `0 spans · 0 files · 0 tok · started just now`. Breadcrumb collapses to `LAST   —`. |
| Very long breadcrumb summary                          | Summary ellipsises (CSS); tooltip on hover shows full text. RelTime never pushed off-screen. |
| Pane width < 720 px                                   | `LAST` breadcrumb hides (`@container` query or media fallback); counter row stays visible; card list switches to `SubAgentCardCompact` per existing rule. |
| Subagent list arrives mid-frame (live update)         | `aria-live` polite announce; cards mount with existing virtualizer fade-in. |
| Identical-status sub-agents bursting in (e.g. 3 newly stuck) | Bucket count animates one numeral pulse per increment, debounced to one pulse per 200 ms. |

---

## References

Inspirations actually used (not just scanned):

- **GitHub Actions sidebar** — *the* north-star for "children always
  visible." Our `All`-default + structural list mirrors the pattern that
  no filter can hide the existence of a child.
  https://docs.github.com/actions/managing-workflow-runs/using-the-visualization-graph
- **Linear sub-issue list on a parent issue** — confirmed the inline-list
  pattern (status icon + title + metadata, no chrome between viewer and
  data). We adopt the "one canonical status vocabulary across the app"
  rule via our existing `Badge` variants.
  https://linear.app/docs/parent-and-sub-issues
- **LangSmith run tree status dots** — color vocabulary (green=live,
  red=error, gray=ended) maps directly onto our `--state-*` semantic
  tokens. We extend with the `stuck` hollow-ring to encode "failed by
  silence" without inventing a fifth color.
  https://docs.langchain.com/langsmith/trace-with-langchain
- **macOS Finder column-view "Show all" affordance** in the search
  scope bar — provenance for the "Show all" button copy. The Finder
  pattern of "the search auto-broadens when it would otherwise return
  zero" is the macOS-native parent of our auto-recovery flow.
- **Linear's empty-state copywriting** ("No sub-issues yet — add one
  below" template) — provenance for our `total === 0` copy that *names
  the action that unblocks the empty state* rather than just stating
  the absence.

Reference screenshots are stored in
`/Users/mengxionghan/workspace/agent-viz/docs/features/replay-detail-redesign/screenshots/`
(user-supplied "before" screenshots) and will be augmented with QA's
"after" screenshots once Dev ships.

---

## Out of scope (explicit, to prevent drift during Dev)

- Topology card / tree visualization (the 10× version).
- Fixing `deriveSubAgentStatus` mis-bucketing (`Q-DEV-STUCK-CLASSIFIER`).
- Any change to `SubAgentCard` internals.
- Any change to `FilesTouchedPanel` or `ActivityMiniStrip` other than
  the vertical reflow caused by the strip shrinking.
- A persistent right-side files rail (deferred per session-agent-detail
  iter-1).
