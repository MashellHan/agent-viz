# window-default-fullscreen — Design (iter-1)

> Numerical / layout feature. PM pre-called the two design questions; this
> doc verifies them at real screen sizes, audits readability, and
> pre-specs the deferred sidebar resize handle so iter-2 has a target.
> No new design-system tokens introduced.

---

## Decisions on PM-flagged questions

### Q-DESIGN-1 — Sidebar pixel width: **240 px** (not 225)

**Resolution: raise from PM's pre-call of 225 → 240.**

Three reasons in priority order:
1. **The design system already says 240** (`DESIGN-SYSTEM.md:908` —
   `SidebarTabs` block: "36 px strip at the top of the **240 px**
   sidebar"). Shipping 225 would put the live CSS at odds with our own
   DS doc on day one. The user's screenshot was measured by eye at
   "about 225"; a 15-px delta is well within visual measurement error
   on a screenshot, and the existing DS number is the binding spec.
2. **240 is HIG-aligned and Linear-aligned.** Apple `NavigationSplitView`
   ideal = 240; Linear sidebar ≈ 240. We get free convention compliance.
3. **Three-pill `SidebarTabs` reads cleaner at 240.** The strip is
   `Active N · Idle N · Ended N` — at 225 px, with 36-px strip height
   and the 4-px `--sidebar-tab-radius`, the third tab loses about 6 px
   of inner padding once the count gets to 2 digits (`Ended 12`). At
   240 px each pill comfortably accommodates label + 2-digit count
   without truncation.

Trade-off: middle column is 15 px narrower than the literal screenshot.
At every tested viewport (below) the middle still clears its 480-px
floor with margin, so the loss is invisible.

### Q-DESIGN-2 — Inspector proportional formula: **42% × viewport, clamped [560, 1100]** (PM's pre-call holds)

**Resolution: keep 42%.**

1. The user's reference screenshot measures 850 / 2000 ≈ 42.5%.
   42% is the closest round number on the lower side — round-down
   protects the middle column from getting squeezed at sub-1600
   widths.
2. At 1440 px (MacBook Pro 14" maximized), 0.42 × 1440 = 605 just
   barely clears the 560 floor; we are reading the conversation at
   its designed minimum, not below it. Dropping to 40% would put us
   at 576 — still above 560, but the margin disappears as soon as a
   user shrinks the OS window 50 px.
3. At 5120 px (Studio Display), 0.42 × 5120 = 2150 hits the 1100
   ceiling already established by `inspector-agent-conversation`
   iter-4. No change to that ceiling needed.

---

## Verification at common Mac display sizes

All numbers below assume sidebar = **240 px**, gap = 0 px (CSS Grid
tracks have no implicit gap; the existing `.app-grid` does not declare
a `gap`), inspector = `clamp(560, 0.42 × W, 1100)`, middle = remainder.

| Display | Viewport W | Sidebar | Inspector | Middle | Notes |
|---|---|---|---|---|---|
| MBP 14" maximized | **1440** | 240 | clamp(560, 605, 1100) = **605** | **595** | Inspector 5 px above floor; middle 115 px above 480 floor. Both readable. |
| Standard FHD | **1920** | 240 | clamp(560, 806, 1100) = **806** | **874** | Sweet spot — middle and inspector roughly equal, both generous. |
| QHD 27" | **2560** | 240 | clamp(560, 1075, 1100) = **1075** | **1245** | Inspector approaches ceiling; middle is luxurious. |
| Studio Display | **5120** | 240 | **1100** (ceiling) | **3780** | Ceiling kicks in. Middle gets the rest — fine for the two-tier replay layout (cards arrange in a single tall column; lateral excess is whitespace, not visual cost). |
| Window-min | **1100** | 240 | clamp(560, 462, 1100) = **560** (floor) | **300** | ⚠ Middle = 300 px, **below** 480-px floor. See "Min-width interaction" below. |

### Min-width interaction at the 1100 px window-min

The PM spec says window min = 1100 px and middle min = 480 px. With the
revised 240-px sidebar, **the math no longer adds up**:
`240 + 480 + 560 (inspector floor) = 1280 px`. The user *cannot* drag
the OS window down to 1100 px without one column going under floor.

Two options:

- **Option A** (recommended): raise the OS window-min from 1100 → **1280
  px**. PM's 1100 was computed against 200 + 480 + 320 + 16 = 1016. With
  the inspector's *real* floor of 560 (from `inspector-agent-conversation`
  iter-4) and the DS-aligned 240 sidebar, 1280 is the honest minimum.
  Still well below the existing 1200 floor + a tolerable 80 px reduction
  from PM's intent.
- Option B: keep window-min at 1100 and let the inspector shrink below
  560. Rejected: that contradicts the entire premise of
  `inspector-agent-conversation` iter-4 (the conversation transcript
  becomes unreadable below 560 px, which is the bug we just spent four
  iterations fixing).

**Designer pre-call: Option A. Window-min = 1280 × 700.** Dev: please
update `tauri.conf.json` `minWidth` to 1280, not 1100. Update the AC10
expectation accordingly.

### Replay two-tier layout above-the-fold check at middle = 595 px

PM asked: "is replay usable at middle = 515?" With the corrected
numbers (sidebar 240, window-min 1280), the worst-case middle is **595
px** (at MBP 14" maximized) or **480 px** (only if user drags below
their maximized state to ~1200 px wide, hitting the middle floor).

At middle = **595 px** (the realistic worst case):
- `MainAgentTier` chrome (border + 12 px tier-padding-inline × 2 + 3 px
  accent stripe) consumes 27 px → inner usable = 568 px.
- `MainAgentStrip` is a single-row component already designed against
  the 480-px floor (`replay-two-tier-layout` Designer review). Renders
  cleanly with 88 px to spare.
- `CurrentActionBlock` reflows naturally. Verified.
- Inter-tier gap: 16 px (`--space-4`).
- `SubAgentsTier` header (28 px) + `SubAgentRollup` (~32 px) + first
  card (~88 px in compact form) = first card visible by ~330 px from
  top of center pane. Above the fold on any 700-px-tall window.

At middle = **480 px** (CSS floor, only reachable if user actively
shrinks below maximized): same components reflow; one-line truncation
in `MainAgentStrip` last-action region. Acceptable degraded state —
the user is actively making the window small and gets what they
asked for.

**Verdict: replay above-the-fold guarantee holds at all viewports
≥ window-min.** No replay-layout regression from this feature.

---

## Sidebar resize handle — iter-2 pre-spec (NOT shipping in iter-1)

Even though iter-1 ships sidebar fixed at 240 px, document the iter-2
target so when the user requests it, we don't redesign from scratch.

### Anatomy (reuses cross-feature `ResizeHandle` pattern from
`DESIGN-SYSTEM.md:1869`)

- **Location**: vertical edge between `.left-pane` and the middle
  column. Anchor on the right edge of `.left-pane` with -4 px overhang
  (matches the inspector handle's mirroring on the left edge of the
  inspector).
- **Visual**: identical to inspector handle — 1 px hairline
  (`--border-strong` @ 0.6) at rest, 2 px (`--accent` @ 0.7) on hover,
  2 px (`--accent` @ 0.9) on active drag. Cursor `col-resize`.
- **Hit zone**: 8 px wide. `role="separator"` `aria-orientation="vertical"`
  `aria-label="Resize sidebar"` `aria-valuemin={200}` `aria-valuemax={400}`
  `aria-valuenow={current}`.
- **Bounds**: `clamp(200, drag, 400)`. 200 = HIG floor; 400 = HIG ceiling
  (sidebar wider than 400 starts to look like a content pane and
  competes with middle).
- **Default reset**: double-click snaps to **240 px**.
- **Keyboard**: `←/→` ±16 px, `Shift+←/→` ±64 px, `Home`→200, `End`→400.
- **Persistence**: new `localStorage` key `agent-viz.sidebar.width`.
  Mirrors the existing `agent-viz.inspector.width` pattern. Migration:
  none (new key; absence = use 240 default).

### What iter-2 needs from this iter-1 ship

Iter-1 sets `grid-template-columns: 240px minmax(480px, 1fr) auto`.
Iter-2 will need to convert the `240px` literal to `var(--sidebar-w,
240px)` and let the resize handle write `--sidebar-w` to the
`<html>` element (same technique inspector uses). Dev: please use a
CSS custom property even in iter-1 so iter-2 is a 1-line CSS change
plus the handle component. Suggested: `--sidebar-w: 240px;` declared
on `:root`, used as `grid-template-columns: var(--sidebar-w, 240px)
minmax(480px, 1fr) auto;`.

---

## Visual treatment summary (no new tokens)

This feature touches numbers in `tauri.conf.json` + `src/App.css` +
`src/replay/store.ts` only. No new color, spacing, type, or motion
tokens introduced. Verifications:

- Sidebar background: existing `--gray-1` (panel). No change.
- Middle column: existing `--bg-app`. No change.
- Inspector: existing `--inspector-w-min: 320px` floor, plus our
  proportional first-paint default. No change to inspector chrome.
- Resize behavior on inspector handle: unchanged (`ResizeHandle`
  pattern persists).

The DS document needs **one minor edit** post-ship to keep numbers
consistent:
- `DESIGN-SYSTEM.md:908` already says "240 px sidebar" — no edit.
- The `inspector-w-min: 320px` token is referenced but our practical
  *first-paint floor* is now 560 px. This is a behavioral floor
  (clamp lower bound), not a CSS `min-width`. Designer recommends
  Dev keep `--inspector-w-min: 320px` as the post-drag absolute
  floor (so users who actively drag inspector narrow can still get
  to 320), and document the 560-px clamp as a *first-paint
  initialization* concern. No DS edit needed.

---

## Accessibility

- No new interactive controls in iter-1 (sidebar resize is iter-2).
- Inspector handle a11y is unchanged from `inspector-agent-conversation`
  (full keyboard nav, ARIA values, focus ring).
- The `maximized: true` Tauri behavior is detected by VoiceOver as a
  standard window — no announcement needed.
- Verify on iter-2: sidebar-resize-handle keyboard parity with
  inspector handle (same key bindings).

---

## Edge cases

| Case | Behavior |
|---|---|
| Cold launch on 1280×800 (smallest supported) | Window opens maximized, all three columns at floor or close to it. Usable; further shrink blocked by OS min. |
| Cold launch on 5120×2880 Studio Display | Inspector clamps to 1100; middle gets ~3780 px. Whitespace flanking the two-tier replay column is acceptable (cards centered in a max-width container is *not* required iter-1 — defer to a "wide-display content centering" feature if user complains). |
| User drags inspector to 320 px (below 560 first-paint floor) | Allowed. The 560 clamp is initialization-only; user override always wins. (Matches PM's Q-DEV-2 conservative stance.) |
| Returning user with persisted `agent-viz.inspector.width = 560` | Honored. They keep their old default. To opt into the new proportional default they clear localStorage. PM-acknowledged. |
| Multi-monitor, app launches on a small external display | `window.screen.availWidth` reads that display. Inspector default is proportional to *that* display. If user moves the window to a larger display, the inspector keeps the original first-paint width (no reflow). Acceptable iter-1; "per-display proportions" logged as out-of-scope. |
| User has Dock on the side eating ~80 px | Maximized window respects the Dock automatically (Tauri uses macOS available-frame). Inspector default proportional to actual viewport. Correct. |
| `prefers-reduced-motion` | No motion changes in this feature. Maximize is an OS-level window state; no fade in/out. |

---

## References

- **User screenshot** (`00-spec.md`) — literal source of truth for
  proportions. Measured ~225 sidebar / ~850 inspector / ~2000 viewport.
  Designer adjusted sidebar 225 → 240 to match the existing DS spec
  and gain HIG/Linear convention compliance; inspector 850 / 2000 ≈
  42.5% rounded to 42%.
- **Apple HIG `NavigationSplitView`** (https://developer.apple.com/design/human-interface-guidelines/) —
  sidebar ideal 240 / min 200 / max 400 referenced for sidebar
  bounds. Inspector bounds intentionally exceed HIG (we are not a
  metadata inspector, we are a conversation transcript).
- **Linear desktop** (https://linear.app/docs/display-options) —
  240 px sidebar + side-fixed/middle-flex resize behavior is the
  closest-feeling competitor; we replicate.
- **`DESIGN-SYSTEM.md` § replay-two-tier-layout** (lines 1690–1810) —
  middle column min 480 px, tier paddings, above-the-fold guarantee.
  Verified intact at our worst-case middle width (595 px).
- **`DESIGN-SYSTEM.md` § ResizeHandle** (lines 1869–1897) — the
  iter-2 sidebar handle reuses this pattern wholesale.
- **`inspector-agent-conversation` 02-design.md** — the 560 / 1100
  inspector clamp bounds originated here; this feature inherits them.
