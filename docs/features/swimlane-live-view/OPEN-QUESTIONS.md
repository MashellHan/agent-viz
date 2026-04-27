# swimlane-live-view — Open Questions

> Documented per CLAUDE.md: PM does not ask the user mid-pipeline. Each
> question has a working assumption; Designer / Dev proceed on the
> assumption. Revisit at `04-qa-report.md` time.

---

## Q1 — Sub-lane depth > 2

**Assumption**: cap visible sub-lanes at depth 2; deeper dispatches collapse
to a `+N` chip on the parent dispatch dot. None of the 777 corpus sessions
exhibit depth > 2.

**Risk**: low.
**Revisit if**: a real session in dogfood goes 3-deep and the chip is
unreadable.

---

## Q2 — Burst clustering at the live edge

**Assumption**: dots within < 2 px of each other (i.e., sub-second clusters
in the 10-min view) collapse to a "stacked dot" with a numeric chip
(e.g., `⊙3`). Hover expands to a vertical inline strip.

**Risk**: medium — Designer needs to draw this. If the chip eats too much
visual weight we should consider a thin vertical bar instead.
**Revisit at**: `02-design.md`.

---

## Q3 — Lane sort policy in Rewind

**Assumption**: in Rewind mode, lane order stays *frozen* at whatever it was
when Rewind started — don't re-sort by recency-as-of-cursor. Mei's mental
model is "the lanes were laid out like this when I clicked back; let me
trace across them spatially."

**Risk**: low.
**Revisit if**: dogfood shows users expecting the lanes to re-sort.

---

## Q4 — Bash failure outline vs. v0.5 anomaly outline

**Assumption**: bash failures own `--danger` outlined dot today. v0.5
anomaly detector will use a distinct treatment (likely small `!` glyph or
`--warn` overlay). PM-for-anomaly inherits this constraint.

**Risk**: low — strictly forward-compatible.

---

## Q5 — Per-lane state store: Zustand vs. roll-our-own

**Assumption**: per-lane state (`spans`, `lastSeenTimestamp`, scroll/pan
position) is held in a Zustand store. session-foundation didn't introduce a
global store; this is the first feature that needs cross-component sharing
(swimlane lane ↔ session-list selection ↔ right-pane span list). Per
ARCHITECTURE.md note from session-foundation, "reach for Zustand before
Redux."

**Risk**: low — a documented architectural decision.
**Revisit at**: Dev's `03-tech.md`. Lead may want to mirror the choice into
ARCHITECTURE.md once Dev confirms.

---

## Q6 — Filter persistence beyond URL hash

**Assumption**: filter state lives in URL hash only (good for refresh; lost
across app restarts). No localStorage persistence in v0.2; intentionally no
"saved view" surface.

**Risk**: low.
**Revisit if**: dogfood shows users repeatedly typing the same filter.

---

## Q7 — Dot tooltip vs. right-pane span row click target

**Assumption**: hovering a dot shows a 280 px tooltip (kind, summary,
duration, token cost). Clicking the dot scrolls + highlights the
corresponding row in the right-pane span list. Right-click is reserved for
v0.3 (no menu in v0.2).

**Risk**: low.
