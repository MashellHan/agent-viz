# sidebar-title-project — 02-design

> Iter 1. Designer. Builds on PM `00-spec.md` (3-line row, 72 px). All decisions ride existing `DESIGN-SYSTEM.md` tokens — no new font sizes, no new colors. One new token (`--row-height-stacked-3`) plus a "stacked metadata row" pattern documented in DESIGN-SYSTEM.md.

## 1. Direction

Borrow Things 3's "bold project on line 2" pattern. Stack three lines per row using the existing type ramp:
- Line 1 — `--type-title` (14/20, 600) — title (unchanged primitive).
- Line 2 — `--type-body` (13/18, **700**) — project label, primary color.
- Line 3 — `--type-meta` (12/16, 400) — full path · branch · `N spans` · relTime, secondary color.

Net row = 8 + 20 + 2 + 18 + 2 + 16 + 8 = **72 px**. CSS-only diff. Leaves room for `sidebar-project-chip` P1 follow-up.

## 2. PM open questions

### Q-DESIGN-1 — Font ramp: 14 / 13-bold / 12

Stepped, not co-equal. Why:
- Two co-equal 14-weight-600 lines compete for the headline; eye can't resolve which is the work-unit name.
- Things 3 uses exactly the stepped pattern (title 600 / project 700 / meta 400). 20-year-validated.
- 13 px on line 2 frees ~7 px of horizontal width for `parent/leaf` disambig (`agent-viz/src` ≈ 95 px @ 13 px vs ≈ 102 px @ 14 px) inside a 240 px sidebar.

| Line | Token         | Size/LH | Weight | Color              |
|------|---------------|---------|--------|--------------------|
| 1    | `--type-title`| 14 / 20 | 600    | `--text-primary`   |
| 2    | `--type-body` | 13 / 18 | **700**| `--text-primary`   |
| 3    | `--type-meta` | 12 / 16 | 400    | `--text-secondary` |

Weight 700 (vs title's 600) is the trick: one step *bolder* makes the smaller-but-bold project line a co-equal scan target without enlarging it.

### Q-DESIGN-2 — Row height 72

```
padding-top    8     (--space-2)
line 1        20     (--type-title LH)
gap            2
line 2        18     (--type-body LH)
gap            2
line 3        16     (--type-meta LH)
padding-bot    8     (--space-2)
─────────────────
total         72
```

Tight 2 px gaps (not 4). All three lines belong to one record. Things 3 / Linear / VS Code use ≤2 px between record-internal lines. Breathy 4 px → 76 px → user sees 4 rows instead of 5+ in a 360 px sidebar — wrong tradeoff when the user explicitly cited 7+ live sessions. Encoded as `--row-height-stacked-3: 72px`.

### Q-DESIGN-3 — Selected state on the project line

**No** color shift, **no** bg shift, **no** underline on the project line. Selection stays expressed at the *row* (existing `--bg-row-selected` + 2 px `--accent` left rail). Inner text colors unchanged.

Why:
- Project line is already primary + 700. Pushing to `--accent` would (a) overload that token (currently = focal point) and (b) make the selected row's project line scream louder than its title — wrong hierarchy.
- Row chrome already disambiguates selected; per-line work is redundant.
- Confirms PM recommendation. Things 3 + Linear both leave inner text untouched.

## 3. UX flow

User glances at sidebar. Goal: in <2 s without reading any path, count "how many sessions per project right now".

1. Eye sweeps line 2 top-to-bottom — bold short label = pre-attentive group-by.
2. Within a group, eye reads line 1 (title) only for rows of interest.
3. Line 3 consulted on demand (which clone? which branch? how stale?).

Selection (click anywhere) → row highlights; right pane swaps. Unchanged.

## 4. Row anatomy & visual mock

Vertical flex stack of three children. Line 1 keeps today's horizontal flex (badge | title | source | warn). Lines 2/3 are single-line, ellipsized.

### 4.1 Unselected, populated

```
┌──────────────────────────────────────────────────┐
│ ●live  First user message becomes title…  [src]⚠│  line1: 14/20-600 primary
│ agent-viz                                        │  line2: 13/18-700 primary
│ /Users/m…/agent-viz · main · 47 spans · 2m ago   │  line3: 12/16-400 secondary
└──────────────────────────────────────────────────┘
  ↑ 8 px pad-y, 12 px gutter
```

### 4.2 Selected

```
┃┌─────────────────────────────────────────────────┐
┃│ ●live  First user message becomes title… [src]  │  bg: --bg-row-selected
┃│ agent-viz                                       │  rail: 2 px --accent
┃│ /Users/m…/agent-viz · main · 47 spans · 2m ago  │  text colors unchanged
┃└─────────────────────────────────────────────────┘
```

### 4.3 Disambig (parent/leaf)

```
│ ●live  Refactor selectors module                 │
│ agent-viz/src                                    │  one atomic label
│ /Users/m…/agent-viz/src · main · 12 spans · now  │
```

The `/` is part of the label string; no special styling. `data-project-source="parent-disambig"`.

### 4.4 Missing project

```
│ ●idle  Scratch experiment                        │
│ (no project)                                     │  italic, --text-tertiary
│ (no cwd) · — · 3 spans · 14m ago                 │
```

`(no project)` italic in `--text-tertiary` — flags absence without a warn icon. `data-project-source="missing"`.

## 5. States

| State        | Bg                  | Left rail       | Title            | Project                         | Meta                 |
|--------------|---------------------|-----------------|------------------|---------------------------------|----------------------|
| default      | transparent         | none            | `--text-primary` | `--text-primary` 700            | `--text-secondary`   |
| hover        | `--bg-row-hover`    | none            | unchanged        | unchanged                       | unchanged            |
| selected     | `--bg-row-selected` | 2 px `--accent` | unchanged        | unchanged                       | unchanged            |
| focus (kbd)  | + 2 px outline      | unchanged       | unchanged        | unchanged                       | unchanged            |
| missing proj | (per row state)     | (per row state) | unchanged        | `--text-tertiary` italic        | unchanged            |

No `:active` press treatment beyond existing `--motion-micro` bg transition.

## 6. Interactions

- **Click anywhere** → selects (unchanged).
- **Hover project line** → native `title=` tooltip with full cwd verbatim. OS default latency. Cursor stays default arrow (line 2 is not its own hit target).
- **Hover meta line** → native `title=` with full meta string (full cwd · full branch · exact `N spans` · ISO timestamp from `lastActivityAt`). Activates only when actually ellipsized (`scrollWidth > clientWidth`). Avoids tooltip noise.
- **Hover warn icon** → existing tooltip unchanged.
- **Keyboard nav** → row stays the only focusable unit; `Enter`/`Space` select. Project & meta non-focusable.
- **Motion** — none new. Existing `transition: background var(--motion-micro)` covers hover/select. No animation on the one-shot row-height change at deploy.

## 7. Visual tokens

### Reused (no change)
`--type-title`, `--type-body`, `--type-meta`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--bg-row-hover`, `--bg-row-selected`, `--accent`, `--focus-ring`, `--space-2`, `--space-3`, `--motion-micro`.

### NEW

| Token                       | Value | Use                                              |
|-----------------------------|-------|--------------------------------------------------|
| `--row-height-stacked-3`    | `72px`| Sidebar session row, future 3-line row patterns  |

`--type-body` at weight 700 is an element-level override, NOT a new size token. Documented in the new "Stacked metadata row" pattern entry (DESIGN-SYSTEM.md).

## 8. Components

### Reused
- `<Badge state>`, `<SourceBadge>`, warn glyph — all line 1, unchanged.

### Modified
- `SessionList` row layout: gain `<div class="session-row-line2 t-project">`; rename current line2 → line3 (`session-row-line3 t-meta`).
- Virtualizer `estimateSize: () => 72`.

### New CSS classes
- `.t-project` — color `--text-primary`; font `--type-body` weight 700; nowrap; overflow hidden; ellipsis.
- `.t-project[data-project-source="missing"]` — color `--text-tertiary`; italic.
- `.session-row-line2` — single-line wrapper for project label, full row-width minus gutters.
- `.session-row-line3` — was `.session-row-line2`; plain rename.

### Data attributes (Dev contract)
- `data-testid="session-row-title"` on title `<span>`.
- `data-testid="session-row-project"` on project `<div>`.
- `data-testid="session-row-meta"` on meta `<div>`.
- `data-project-source="basename" | "parent-disambig" | "missing"` on project element.

### Mid-ellipsize on project label
- If `label.length > 30`: render as `firstHalf + '…' + lastHalf` (reuse existing `midEllipsize`, max=30).
- For disambig (`parent/leaf`): apply mid-ellipsize to the whole composite.
- Tooltip always shows the full untruncated cwd.

### Demoted meta line — what gets clipped first
Keep PM's spec order `cwd · branch · spans · relTime` (do NOT reverse). Browser ellipsis clips the rightmost (`relTime`) first when narrow. To recover, **always-on tooltip** on line 3 (when `scrollWidth > clientWidth`) shows the full string. Net behavior: in the common case nothing clips; in narrow-sidebar edge case the user can hover to recover any datum. Considered alternative (reverse DOM order so `cwd` clips first) — rejected because it scrambles the conventional left-to-right read order seen in VS Code/Linear.

## 9. Accessibility

- **Contrast** — all three lines pass WCAG AA (4.5:1) in both themes; tokens already audited.
- **Keyboard** — row remains the only focusable element. Tab order unchanged. `Enter`/`Space` select.
- **Screen reader** — row reads as a single `option` in the `listbox`. Default reading order (title → project → meta) matches visual order. No `aria-label` override.
- **Tooltip** — native `title=` is VO-accessible on macOS.
- **Focus ring** — existing 2 px `--focus-ring` outline; visible against both bg-default and bg-row-selected.
- **Reduced motion** — no new animation.

## 10. Edge cases

| Case | Treatment |
|---|---|
| Empty session list | `<EmptyState>` outside the list (unchanged). No row renders. |
| Long title | Browser ellipsis on line 1. |
| Long project label (>30) | `midEllipsize(label, 30)`. Tooltip = full cwd. |
| Long path on meta | Browser ellipsis from right. Tooltip on hover when actually clipped. |
| `(no project)` | Italic + `--text-tertiary`. No warn icon. |
| Partial-parse `⚠` | Stays line 1, right of source badge. |
| Selected + warn | Both apply; warn is text-color only, doesn't compete with row chrome. |
| Two clones, same basename | Both read `agent-viz`; tooltip disambiguates. |
| Unicode / emoji in cwd | Render as-is. Mid-ellipsize is character-count not grapheme — accept v1 risk. |
| Narrow sidebar (<200 px) | All three lines clip; tooltips recover content. Row stays 72. |
| Dark theme | All chosen tokens already have dark variants. |

## 11. References

- Things 3 sidebar — bold project on line 2 of a task row. <https://accordingtoandrea.com/2019/10/29/quirks-with-the-things-3-sidebar/>
- Linear inbox — title-first + meta chips (chip variant deferred to P1). <https://xavd.id/blog/post/perfect-project-management-with-linear/>
- VS Code recent workspaces — workspace name primary, full path secondary. <https://code.visualstudio.com/docs/editing/workspaces/workspaces>
- Cursor history — what NOT to do for multi-repo. <https://forum.cursor.com/t/chat-history-folder/7653>
- Existing repo precedent: swimlane lane headers already do a 2-line basename+meta stack at smaller scale. Aligning vocabulary motivates the new "stacked metadata row" pattern entry.

---

### Notes for Dev

- One new class (`.t-project`); one rename (`.session-row-line2` → `.session-row-line3`); one new `.session-row-line2` wrapper for the project; one virtualizer constant (`72`).
- `deriveProjectLabel` is PM-specced (00-spec §3.2). Designer requires it returns `{ label, source, tooltip }` so the row sets `data-project-source` and `title=`.
- DO NOT add a chip, color hash, or icon in v1 — that's the explicit `sidebar-project-chip` P1 feature.
