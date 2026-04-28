# swimlane-retire — Design (iter-1, rubber-stamp)

> Designer pass for PM Decision A (kill swimlane outright). No new components,
> no new tokens. This doc confirms the tab-strip layout, ⌘ keybinding plan,
> tooltip text, and migration UX, then hands a checklist to Dev.

---

## 1. ModeTabs visual confirmation (Flow + Overview, two tabs)

Reviewed `src/replay/replay.css` `.mode-tabs` rules (lines 5–32) and `ModeTabs.tsx`.

- Layout is `display: flex` with `gap` between buttons. **No dividers, no
  separators, no positional borders** between tabs — removing the middle
  Swimlane `<button>` leaves zero orphan chrome.
- Active state uses `background: var(--accent-soft); color: var(--accent)` on
  the button itself — self-contained, no underlines that span the strip.
- Hover state likewise self-contained.
- Strip height stays at 36 px regardless of button count. Two tabs at
  approximately 60–70 px each + 8 px gap renders as a compact ~140 px cluster
  flush-left. **This is visually balanced** — comparable to the existing
  two-state strips on Linear (Active / Backlog), Raycast root tabs, etc.
- The `breadcrumb-strip` early-return path is unaffected.

**Verdict**: rubber-stamp. No CSS changes required. No empty-state risk inside
the strip itself.

ASCII (post-removal):

```
┌────────────────────────────────────────────────────┐
│  [ Flow ]  [ Overview ]                            │  ← .mode-tabs (36 px)
└────────────────────────────────────────────────────┘
```

vs. today:

```
│  [ Flow ]  [ Swimlane ]  [ Overview ]              │
```

## 2. Keybinding plan — CONFIRM PM proposal

| Key | Today | After retire | Rationale |
|---|---|---|---|
| ⌘1 | Flow | Flow | unchanged |
| ⌘2 | Swimlane | **Overview** (alias) | Preserve muscle memory; ⌘2 was the second-most-pressed center-mode key. Routing to Overview is the closest semantic match (multi-session situational awareness). |
| ⌘3 | Overview | Overview (canonical) | unchanged |
| ⌘4+ | unbound | unbound | Reserved for future modes. |

**Decision: confirm PM proposal as-is.**

Rejected alternatives:
- *Unbind ⌘2* — punishes muscle memory for zero benefit; user will press it
  for weeks before relearning. Defaulting to Overview is cheap.
- *⌘2 toggles sidebar* — overloads a keybinding the user already associates
  with center-pane mode. Confusing.
- *Remap ⌘2 → Flow with breadcrumb* — Flow already owns ⌘1; doubling up adds
  no information.

## 3. Overview tab tooltip — CONFIRM PM proposal

Tooltip text on the Overview `<button>`:

```
Overview (⌘2 / ⌘3)
```

Rationale: discoverability beats minimalism. Without `⌘2` in the tooltip,
the user discovers the alias only by accident (or by reading release notes,
which they won't). Cost is 5 extra characters in a hover-only string. Worth it.

Future cleanup (out of scope for this pass): once muscle memory rebuilds —
say, a month after ship — drop `⌘2` from the tooltip and let it remain a
silent alias. Track as Q-DESIGN-2 (backlog).

## 4. DESIGN-SYSTEM token audit

Searched `docs/DESIGN-SYSTEM.md` for `swimlane` / `lane`. Found two distinct
populations:

### 4a. True swimlane-only tokens (now dead)

Lines 71–80, 128–143, 241–293, 322–336, 360–375 — all the `--swimlane-*`,
`--lane-h-*`, `--sublane-*`, `Swimlane*` component entries, swimlane-specific
keyboard table rows.

### 4b. Tokens aliased / referenced by surviving features

- Line 394: `--replay-row-h-compact: 32px (alias of --lane-h-compact)` —
  consumed by replay timeline density.
- Lines 620–630: `flow-layout-redesign` notes `SubLaneBracket` was adapted
  into `IndentBracket`; "all density tokens (`--lane-h-compact|default|roomy`)
  and motion tokens" are reused.
- Lines 1348–1357: `--lane-fill-*-dark/light` for **Flow canvas** (not
  swimlane — these are the four-lane Flow band fills).

### Decision: do NOT delete swimlane-vocab entries from DESIGN-SYSTEM.md in this pass.

Reasons:
1. Several Flow / Replay tokens **alias** `--lane-h-*` — silently deleting
   them would break visual snapshots in shipped features.
2. Per spec: `docs/features/swimlane-live-view/` is preserved as a "shipped
   then retired" historical record. The design-system entries are part of
   that record.
3. Two-way door — if swimlane is ever resurrected, the spec block makes
   restoration cheap.

### Recommended follow-up (NOT this pass)

A future `design-system-cleanup` micro-feature should:
- Move the `--swimlane-*`, `--lane-h-ended`, `--sublane-*`, `Swimlane*`,
  `BurstStripPopover`, `IdleCollapse`, `EndedLaneStrip`, `SubLane`,
  `SubLaneBracket`, `LaneFocusRing`, `TimeRuler`, `LiveEdgeMarker` entries
  into a new `## Retired components` appendix at the bottom of DESIGN-SYSTEM.md.
- Promote `--lane-h-compact|default|roomy` to standalone density tokens
  (drop the "lane" prefix or alias them as `--row-h-*`) so the Flow / Replay
  consumers no longer reference dead vocabulary.
- Strip swimlane-only keyboard rows from the keymap table (lines 322–336
  marked `(NEW)` for swimlane).

Filed as Q-DESIGN-3 in OPEN-QUESTIONS.md.

**`DESIGN_SYSTEM_UPDATED` for this pass: NO.**

## 5. Visual / UX regression risks

| Risk | Mitigation |
|---|---|
| User presses ⌘2 expecting Swimlane → lands on Overview without warning. | Acceptable. Tooltip on Overview tab calls out `⌘2`. Two-way door if user complains. |
| `localStorage['agent-viz.mode'] === 'swimlane'` users boot into a blank pane during the migration tick. | Migration is **synchronous** in the lazy `useState` initializer — no flash. PM Q-DEV-1 settled this. **Do not show a migration toast or banner** — silent is correct; users explicitly asked for the surface to disappear. A banner advertising removal contradicts the directive. |
| Empty-state where Swimlane used to be — does anything else mount in that pane region? | No. The center pane is owned by `Flow` or `Overview`; removing the swimlane mode means the ternary at `App.tsx:373` simply has one fewer branch. No new "what was here" placeholder. |
| Inspector regresses when the `mode === 'swimlane'` branch is removed. | Dev must verify Inspector renders correctly in both Flow and Overview (AC10). Designer's spot-check: Inspector kind-aware bodies are driven by the **selected span's `kind`**, not by `centerMode`, so the swimlane branch is likely dead-code. Confirm in Dev pass. |
| Snapshot tests reference swimlane CSS classes. | Out of scope visually; QA's domain. |
| Tab-strip looks "too sparse" with only two tabs. | Verified above — 36 px strip with two flush-left tabs reads as deliberate, not empty. Linear and Raycast both ship two-tab strips at this density. |
| Future "Retired" tab indicator in the strip? | **No.** Don't tombstone the surface. The user wants it gone, not memorialized in chrome. |

## 6. Dev checklist (use this as your AC-traceable handoff)

> All ACs from `00-spec.md` § Acceptance Criteria. Designer adds visual checks
> only — no functional re-litigation.

- [ ] **DC-1** ModeTabs renders exactly two `<button>` elements: `Flow`,
      `Overview`. `data-testid` survives: `mode-tab-replay`, `mode-tab-overview`.
      `mode-tab-swimlane` removed.
- [ ] **DC-2** Active state uses existing `var(--accent-soft)` /
      `var(--accent)`. Do not add new active-state styling.
- [ ] **DC-3** Overview tab `title` attribute = exact string
      `Overview (⌘2 / ⌘3)`. (AC9.)
- [ ] **DC-4** Flow tab `title` attribute unchanged: `Flow (⌘1)`.
- [ ] **DC-5** ⌘2 keyboard handler routes to `setCenterMode('overview')`
      (AC4). No-op on the previous code path that called
      `setCenterMode('swimlane')`.
- [ ] **DC-6** No new CSS in `replay.css`. Do not delete `.mode-tabs` /
      `.mode-tab` rules — they're shared.
- [ ] **DC-7** localStorage migration is **silent**: no toast, no banner, no
      console.log. Just rewrite `'swimlane' → 'replay'` in the lazy initializer
      (AC6).
- [ ] **DC-8** URL `?mode=swimlane` coerces to `?mode=replay` (AC7) —
      do not retain the query string with the old value (rewrite via
      `history.replaceState` is fine; not required).
- [ ] **DC-9** Do not introduce a "Retired" / "Lab" placeholder anywhere in
      the chrome.
- [ ] **DC-10** Do not edit `docs/DESIGN-SYSTEM.md` in this pass (cleanup is
      a separate follow-up, Q-DESIGN-3).
- [ ] **DC-11** `CenterMode` TS union narrows to `'replay' | 'overview'`.
      Verify no other file imports the old union with `'swimlane'`.

## 7. References

- **Spec**: `docs/features/swimlane-retire/00-spec.md`
- **Component under change**: `src/replay/ModeTabs.tsx` (lines 6, 50–57 removed)
- **Tab-strip CSS (unchanged)**: `src/replay/replay.css` lines 5–32
- **Design-system entries to leave alone for now**:
  `docs/DESIGN-SYSTEM.md` lines 71–80, 128–143, 241–293
- **Prior swimlane ship records (preserve)**:
  `docs/features/swimlane-live-view/`
- **Two-way door commit**: `e8a6295` (sidechain-join iter-3)
