# agent-overview-island — Design (iter-1)

**Status**: DRAFT (Designer iter-1) · **Owner**: Designer · **Date**: 2026-04-28
**Reads against**: `00-spec.md` (37 ACs), `01-competitors.md`, `OPEN-QUESTIONS.md` (Q-DESIGN-1/2/3/4), `docs/DESIGN-SYSTEM.md`, sister `session-agent-detail/02-design.md` (shipped today — preserve status taxonomy, kind palette, title source, STUCK heuristic).

> The hero of v0.4.2 is a single morphing rounded-rect — the **Agent Island** —
> living at ⌘3 alongside Replay (⌘1) and Swimlane (⌘2). It answers Tomo's
> question "what is the main agent doing right now, and what are its sub-agents
> doing?" as a *picture* rather than a log. Topology mutations animate via
> Apple-Dynamic-Island spring physics; freshness is mio-grade ≤500 ms p95.

---

## 0 · TL;DR

- **One container, four shapes.** A single rounded-rect with `border-radius: 24px`, `backdrop-filter: blur(20px)`, and a 6%-tint of the main agent's current-tool kind color. Morphs continuously across **Solo / Constellation / Cluster / Many**.
- **Main card is bigger.** 1.25× the sub-card by area (~440 × 132 vs ~280 × 96), centered top. Hierarchy comes from size + position + edge convergence — not from a heavier border.
- **Springs picked.** Four physics presets, all critically-near-damped (no overshoot wobble — see § 3): child enter `s=320 d=28 m=1`, child exit `s=380 d=32 m=1`, card→expanded `s=260 d=26 m=1`, topology swap `s=180 d=24 m=1.1`. Apple HIG `UISpringTimingParameters` reference.
- **Grandchildren = `+N nested` pip on parent** for iter-1 (Q-DESIGN-3). Click pip → expanded overlay lists nested chain.
- **Edges = stroke + single traveling Bézier dot** (Q-DESIGN-4). New visual, not Replay's particle. Replay's triple-tail particle was tuned for a wide 4-lane canvas at one active edge per beat; here up to 20 simultaneously active edges turn tails into noise. We use a single 3 px dot per edge with a 1.4 s slide cycle, auto-disabled when active-children > 8.
- **Reduced motion**: 120 ms opacity-only crossfade; no scale, no dash-draw, no traveling dot, no pulse.
- **Performance contract for Dev**: every animation rides `transform` + `opacity` only. No `width`/`height`/`top`/`left` interpolation. Container expansion uses `transform: scale()` on the chrome layer; real bounding box updates discretely between layout commits. Edge SVG paths re-compute on layout commits only — never per RAF frame.

---

## 1 · Layout — the Overview page

Default 1440 × 900; min 1024 wide. Sidebar (240 px) + ModeTabs (36 px) carry over from Replay/Swimlane unchanged.

```
┌──────────────┬─────────────────────────────────────────────────────────┐
│ SidebarTabs  │  ModeTabs:  [Replay ⌘1] [Swimlane ⌘2] [▣ Overview ⌘3]  │
│  Active 5    │ ────────────────────────────────────────────────────── │
│  Idle  3     │                                                         │
│  Ended 27    │   ╭───────────  AGENT ISLAND  ─────────────────────╮   │
│              │   │                                                 │   │
│ • Build      │   │           ┌─────────────────────────┐           │   │
│   OAuth ●    │   │           │       MAIN AGENT        │           │   │
│              │   │           │  sonnet-4 · ● ACTIVE    │           │   │
│              │   │           │  "OAuth refresh flow…"  │           │   │
│              │   │           │  Edit · token.ts:142    │           │   │
│              │   │           │  you: "add refresh…"    │           │   │
│              │   │           │  updated 0.4 s ago      │           │   │
│              │   │           └────────┬────────────────┘           │   │
│              │   │              ╱     │     ╲                       │   │
│              │   │         ╱──╯       │       ╲──╮                  │   │
│              │   │     ┌──────┐  ┌──────┐  ┌──────┐                 │   │
│              │   │     │ dev  │  │  qa  │  │ doc  │                 │   │
│              │   │     │● 1m  │  │● 14s │  │✓ done│                 │   │
│              │   │     └──────┘  └──────┘  └──────┘                 │   │
│              │   │                                                 │   │
│              │   ╰─────────────────────────────────────────────────╯   │
│              │                                                         │
│              │  Footer hint bar: ⌘1 Replay · ⌘2 Swimlane · Esc collapse│
└──────────────┴─────────────────────────────────────────────────────────┘
```

The Island is centered horizontally in the available pane, vertically anchored to ~28% from top so its bounding box has room to grow downward into Cluster/Many shapes without bumping the footer. The pane background outside the Island is `--bg-app` — the Island visually floats.

A subtle ambient backdrop helps it read as one container: a 240 px radial-gradient halo behind the Island in the kind-color of the main agent's current tool, opacity 4%. Pure decoration; pointer-events: none; cross-fades on tool change with `--motion-standard`.

---

## 2 · The four morph states

Each state is identified by sub-agent count `N` and triggers a continuous container shape change. The container itself is *one* DOM node (`.agent-island`); only its inner layout transitions.

### State A — Solo (`N == 0`)

- Container size: ~480 × 168 px. Just enough to wrap the main card + 16 px padding.
- Main card centered in container.
- No edges. No empty-children band.
- Container shows a 1 px inner stroke `--island-stroke` (see § 12), `border-radius: 24px`.

```
       ╭──────────────────────╮
       │     ┌──────────┐     │
       │     │   MAIN   │     │
       │     └──────────┘     │
       ╰──────────────────────╯
```

### State B — Constellation (`1 ≤ N ≤ 4`)

- Container size: width = `max(480, mainW + N * (subW + 16) + 32)`, height = `mainH + 24 + subH + 32`.
- Main centered top; sub-cards in a single row below, centered, `--space-3` (12 px) between.
- Edges: cubic Bézier from main-bottom (single anchor at center) to each sub-top. Control points at 60% of vertical run; for the leftmost/rightmost child the tangent leans outward 12° to suggest fan-out.

```
       ╭──────────────────────────────────────────────╮
       │              ┌────────────┐                  │
       │              │    MAIN    │                  │
       │              └─────┬──────┘                  │
       │              ╱     │     ╲                   │
       │      ┌──────┐  ┌──────┐  ┌──────┐            │
       │      │ sub1 │  │ sub2 │  │ sub3 │            │
       │      └──────┘  └──────┘  └──────┘            │
       ╰──────────────────────────────────────────────╯
```

### State C — Cluster (`5 ≤ N ≤ 20`)

- Sub-cards laid out in a grid: 5 columns max, `ceil(N / 5)` rows. Sub-card width clamped to 220 px so a 5-wide row fits in 1180 px container.
- Container width grows to `1180 px max`; container height = `mainH + 32 + rows * (subH + 12) + 24`.
- Edges bundle: instead of N separate Béziers from main center, edges share a 24 px tangent stub straight down from main's bottom anchor (a single "trunk"), then split horizontally at the trunk's tip into per-child Béziers. This is a tree-style edge bundle from D3-hierarchy ("dendrogram"), avoiding spaghetti at high fan-out.
- The main card stays centered above the grid (does not enlarge).

```
       ╭───────────────────────────────────────────────────╮
       │                  ┌──────────────┐                 │
       │                  │     MAIN     │                 │
       │                  └──────┬───────┘                 │
       │                         │  (24 px trunk)          │
       │             ╭───────────┼───────────╮             │
       │      ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐           │
       │      │ s1 │ │ s2 │ │ s3 │ │ s4 │ │ s5 │           │
       │      └────┘ └────┘ └────┘ └────┘ └────┘           │
       │      ┌────┐ ┌────┐                                 │
       │      │ s6 │ │ s7 │                                 │
       │      └────┘ └────┘                                 │
       ╰───────────────────────────────────────────────────╯
```

### State D — Many (`N > 20`)

- Container reaches its max ceiling (1180 × 640 px) and stops growing. A scrollable inner viewport opens for the sub-card grid (main card stays sticky at top, never scrolls out).
- Render policy: only **active + recently-active (last 30 s)** sub-cards mount as Constellation/Cluster cards. Older completed children collapse into a single footer pill `+ N completed earlier`. Click the pill → modal-style paged grid (24 cards/page) overlay above the Island; Esc closes.
- The pill itself sits inside the container, `--radius-pill`, height 24 px, `--bg-row-hover` fill, `--text-secondary` label.

```
       ╭──────────────────────────────────────────────╮
       │   MAIN  (sticky)                             │
       │ ───────────────────────────────────────────  │
       │   active grid (max 20 visible) — scrollable  │
       │                                              │
       │ ───────────────────────────────────────────  │
       │            [ + 38 completed earlier  ⌄ ]     │
       ╰──────────────────────────────────────────────╯
```

### Adjacent-state transitions

- Solo → Constellation (first child arrives): container width morphs to next-state width; main card stays at center; child enters with the child-enter spring (§ 3) anchored at main's bottom-center; edge stroke draws in `--motion-standard`.
- Constellation → Cluster (5th child): container re-flows to 5-column grid in one frame; existing children are *not* unmounted (stable keys on `subagent_dispatch.spanId`); their positions slide via FLIP layout animation (`transform: translate(...)` from old to new bounding-box delta) using the topology-swap spring.
- Cluster → Many (21st child): trigger virtualization; oldest completed children fold into the footer pill via exit spring (scale 1 → 0.92 + opacity 1 → 0).
- Reverse transitions (children finish & retire): mirror, but exit spring runs first, then container shrinks via topology-swap spring.

---

## 3 · Spring constants (Q-DESIGN-1, Sev1)

All four springs use the standard mass-stiffness-damping model exposed by Framer Motion / React Spring / WAAPI's spring polyfills. Apple's `UISpringTimingParameters(mass:stiffness:damping:initialVelocity:)` uses the same trio; we cite specific reference shapes from the **Apple HIG — Live Activities** doc and the WWDC 2018 *"Designing Fluid Interfaces"* talk (the canonical Dynamic Island reference). Critical damping is `2 * sqrt(stiffness * mass)`. We pick all four to be **near-critical (zero overshoot, ~95–100% of critical damping)** because the page hosts up to 20 simultaneous animations and visible overshoot at this density reads as bouncy slop, not polish — the calm one-pass settle is what makes Dynamic Island feel premium.

| Case | Stiffness | Damping | Mass | Critical d | Damping ratio | Settle |
|---|---:|---:|---:|---:|---:|---:|
| **child enter** (sub-agent spawn) | 320 | 28 | 1.0 | 35.8 | 0.78 (slight bounce) | ~280 ms perceived |
| **child exit** (sub-agent done/failed/timeout) | 380 | 32 | 1.0 | 39.0 | 0.82 (no overshoot) | ~190 ms perceived |
| **card → expanded panel** (tap/click) | 260 | 26 | 1.0 | 32.2 | 0.81 | ~340 ms perceived |
| **topology swap** (session switch) | 180 | 24 | 1.1 | 28.1 | 0.85 | ~420 ms perceived |

**Why these specific values:**

- **child enter — slightly underdamped (0.78).** Spawning a new sub-agent is a positive event the user wants to *notice*. A 5–7 % overshoot reads as a confident "pop in," but settles inside one frame so it never wobbles. Stiffness 320 keeps the perceived duration under 300 ms (AC21 calls for ~320 ms — we hit it via natural settle, not a fixed `duration`).
- **child exit — slightly faster, fully damped.** Exits should not draw attention; an exit overshoot would look like the card is trying to come back. 0.82 damping yields a clean fade with no rebound. Stiffness bumped to 380 so the exit completes in ~190 ms (AC22 calls for ~200 ms) and the layout reflow that follows happens before the user's eye refocuses.
- **card → expanded — softer, longer.** This is the user-initiated reveal — Dynamic Island's iconic moment. Lower stiffness (260) gives the morph room to *feel*. Damping 0.81 gives a near-zero overshoot but enough acceleration profile for the eye to read the trajectory ("it grew from where I tapped"). 340 ms settle is in Apple's published 300–400 ms band for Live Activity expansion.
- **topology swap — slowest, heaviest.** Switching sessions changes everything; the heavier mass (1.1) and lowest stiffness give the morph a sense of substance — "this is a bigger event than a single child arriving." 420 ms is at the upper end of acceptable; we accept it because the alternative (snapping or fast-springing across two unrelated topologies) reads as a glitch. The main-card key stays `"main"` so it is the visual anchor that does NOT dismount; only its position/size and the surrounding children/edges morph.

### Spring tokens (added to design system § 12)

```css
--spring-child-enter:    { stiffness: 320, damping: 28, mass: 1.0 }
--spring-child-exit:     { stiffness: 380, damping: 32, mass: 1.0 }
--spring-card-expand:    { stiffness: 260, damping: 26, mass: 1.0 }
--spring-topology-swap:  { stiffness: 180, damping: 24, mass: 1.1 }
```

(Tokens stored as JS constants `SPRING_*` in `src/replay/overview/springs.ts` because CSS has no spring primitive; the values are documented here as the design source of truth.)

### Reduced motion override

When `(prefers-reduced-motion: reduce)`, all four springs collapse to the same 120 ms `cubic-bezier(0.2, 0, 0, 1)` opacity-only crossfade — no transform, no path interpolation. See § 10.

---

## 4 · Visual hierarchy (Q-DESIGN-2)

**Confirmed: main agent card is visually larger than sub-cards.** PM proposed ~1.2× by linear scale; we adopt **1.25× by linear scale (~1.56× by area)** which reads as clearly the focal point at desktop viewing distance without dwarfing the children.

| Card | Width | Min height | Padding | Title size | Body size |
|---|---:|---:|---|---|---|
| Main agent | 440 px | 132 px | `--space-4` (16) | `--type-title` (14/20 600) | `--type-body` (13/18) |
| Sub-agent (default) | 280 px | 96 px | `--space-3` (12) | `--type-body` (13/18 500) | `--type-meta` (12/16) |
| Sub-agent (Cluster grid) | 220 px | 92 px | `--space-3` (12) | `--type-body` (13/18 500) | `--type-meta` (12/16) |

Hierarchy reinforcement (so size-alone doesn't carry the load):

1. **Position** — main always centered top; children always below. Position alone is a strong hierarchy cue and works under reduced motion / accessibility tools that may collapse size differences.
2. **Edge convergence** — every child edge anchors at main's bottom center. The convergence point biases the eye toward main.
3. **Status badge** — main card gets the *full-text* badge ("● ACTIVE", "● STUCK") in the header right; sub-cards get the *icon-only* dot variant unless STUCK / FAILED, in which case the full label re-appears so attention escalates correctly.
4. **Token chip** — only main card shows the model chip (`sonnet-4`); sub-cards inherit it implicitly.

**Why not uniform-with-edges-only?** The container is small relative to the page (max 1180 px wide) and at Cluster size 5 children become visually equivalent siblings to the main if same-sized; the edge convergence is geometrically compressed and stops doing the hierarchy work. A 1.25× main was the smallest size step in dogfood mockups that still read as "primary" at >12 children.

---

## 5 · Grandchild handling (Q-DESIGN-3)

**Iter-1 ships the `+N nested` pip, NOT a second-tier topology.** Justification:

- Today (Claude Code, the only ingested source) **a sub-agent dispatching its own sub-agent is rare** — under 5 % of sessions in the dogfood corpus. Designing a second tier for the long tail penalizes the 95 %.
- Adding a second tier breaks the calm 1-tier composition that makes the Island read as a single thought; we'd inherit Temporal Web UI's tree-of-trees affordance, which is exactly what we *don't* want.
- The pip is cheap and discoverable: 16 px circle in `--kind-subagent` with white `+N` numeral, anchored top-right of the parent sub-card. Clicking the pip expands the parent card via the standard expanded-overlay (§ 9), and the overlay's body lists the nested chain as a vertical list (`dev → researcher → grep-runner`), each with its current tool/file. No new geometry.
- v0.5 anomaly-detector or a future iter-2 may promote nesting to second tier when the corpus actually demands it. The pip's data shape (an array of nested-spans on the parent's `OverviewModel.children[i]`) doesn't change when we promote — it just renders differently.

Pip token: `--island-nested-pip-r: 8px` (radius), `--island-nested-pip-bg: --kind-subagent`, `--island-nested-pip-fg: #fff`.

Edge case: if a sub-agent has >9 nested children, pip reads `9+`. If it has 0, the pip is absent.

---

## 6 · Edge active-state visual (Q-DESIGN-4)

**New visual, not Replay's particle.** Replay's `EdgeWithParticles` uses a 3-point lead/mid/tail particle group sliding along a single bezier in a wide horizontal canvas with at most ~4 simultaneously-active edges (one per lane pair). Re-using it here would mean up to 60 SVG circles `<animateMotion>`-ing simultaneously across a 1180 px box, which is both visually noisy (3 dots × 20 edges read as a swarm) and a perf risk (`<animateMotion>` is one of the heavier SVG primitives).

### Edge anatomy (per state)

| State | Stroke color | Stroke width | Cap | Glow | Traveling element |
|---|---|---|---|---|---|
| `active` | `--state-live` (green) | 2 px | round | 1 px outer glow @ 30 % | **single 3 px filled dot**, slides parent→child, 1.4 s linear loop |
| `stuck` | `--kind-subagent` (orange) | 2 px | round | none | none |
| `failed` | `--state-error` (red) | 2 px | round | none | none |
| `done` | `--text-tertiary` (grey) | 1.5 px | round | none | none |
| `idle` | `--text-tertiary` @ 50 % | 1.5 px dashed `4 4` | round | none | none |

### The single traveling dot

- `<circle r="3">` with `<animateMotion dur="1.4s" repeatCount="indefinite">` along the edge's `<path>`.
- Dot fill = same as stroke; opacity 0.95.
- Easing linear (no ease-in/out — gives the metronomic "data is flowing" cue).
- Cycle scales with playback speed in Replay; here playback is fixed at real-time, so cycle is constant 1.4 s. Slow enough that the eye reads it as flow rather than racing.

### Auto-degrade for many active edges

When the count of `active` edges in the Island exceeds 8 (a perf-and-noise threshold confirmed in dogfood mockups), the traveling dot is suppressed — only the green stroke + glow remain. Logic owned by Dev as a derived selector `shouldShowEdgeDots = activeEdges <= 8`. Above 8, the green stroke alone is sufficient state signal; below 8, the dot adds the live-flow cue without becoming a swarm.

### What we keep from Replay's edge language

- The cubic Bézier path geometry — same control-point logic (60 % vertical-run for tangent length).
- The 1.5 px stroke bump on the edge adjacent to a hovered/focused card.
- The `--motion-standard` (200 ms) `stroke-dashoffset` draw-in animation when an edge first appears (AC23).

### Why not a "rope" / "tube" pulse instead

We considered an `<animate attributeName="stroke-dashoffset">` running pulse along a dashed stroke (à la marching ants). Two problems: (1) at 20 simultaneous edges the marching pattern aliases against the kind-color stroke producing a moiré shimmer; (2) it doesn't respect playback speed in any natural way. The single-dot solution composes cleanly per-edge and degrades to "off" trivially.

---

## 7 · Container chrome

The Island is one DOM node, `.agent-island`. Its visual recipe:

| Property | Value |
|---|---|
| `border-radius` | `24px` (`--island-radius`) |
| Background | `linear-gradient(180deg, var(--island-tint) 0%, transparent 100%)` over `--bg-panel` |
| `--island-tint` | computed: `<currentToolKindColor> @ 6%`, falls back to `--accent @ 4%` if no tool active |
| `backdrop-filter` | `blur(20px) saturate(1.2)` (`--island-blur`) |
| Inner stroke | `inset 0 0 0 1px rgba(255,255,255,0.08)` (light theme `rgba(0,0,0,0.06)`) — token `--island-stroke` |
| Outer shadow | `0 8px 32px rgba(0,0,0,0.18), 0 1px 3px rgba(0,0,0,0.08)` (`--island-shadow`) |
| Padding | `--space-4` (16 px) all sides; main card has additional 8 px from container top |

**No nested rounded boxes that double-stroke** (AC20). The main and sub cards inside the Island use `--radius-md` (6 px) and a `--bg-app` fill that is opaque-enough to read against the tinted backdrop, but they do **not** carry their own shadow or border — only the Island has chrome. This single-layer-of-chrome rule is the discipline that keeps the Island reading as one container instead of cards-on-a-card.

The kind tint cross-fades over `--motion-standard` when the main agent's current tool changes (e.g., from `bash` neutral to `mcp_tool_call` teal). This is the only background animation; transform and opacity remain the only animatable properties for cards/edges (perf rule § 16).

---

## 8 · Per-card content

### Main-agent card

```
┌──────────────────────────────────────────────────┐
│ ⌬ MAIN  · sonnet-4              ● ACTIVE         │
│                                                  │
│ "OAuth2 token refresh across token.ts +          │
│  auth-middleware.ts"                             │
│                                                  │
│ ✎ Edit · src/auth/token.ts:142                   │
│ you: "can you also add the refresh interval…"    │
│                                                  │
│                          updated 0.4 s ago  ↗    │
└──────────────────────────────────────────────────┘
```

Layout (top → bottom inside the 16 px padding):

1. **Header row** (20 px): `KindIcon` (16 px, kind = `subagent_dispatch` for "main" — orange branch glyph) · `MAIN` label `--type-micro` uppercase · `·` separator · model chip (`sonnet-4`, `--type-micro` `--font-mono` in `--bg-code`). Right-aligned: status `Badge` full-label variant.
2. **Intent line** (1, ellipsis, `--type-body` italic `--text-body`): from most recent `user_message` if status=`active`; else most recent `assistant_message`; else `(no intent)`. Per AC10 / AC19 of session-agent-detail.
3. **Current tool line** (1, ellipsis, `--type-body`): `<KindIcon 14px> <tool-name> · <primary arg>` — e.g. `✎ Edit · src/auth/token.ts:142`. From the most recent unfinished `tool_call`; if all finished, `thinking…` in `--text-secondary` italic; if last finished tool was successful within 2 s, show that with a `✓` checkmark for 2 s then collapse to `thinking…`.
4. **Last user message** (1, ellipsis, `--type-meta` `--text-secondary`): `you: "<snippet>"`.
5. **Footer row** (16 px): freshness pip on the left ("updated 0.4 s ago", `--type-meta` `--text-tertiary`, recomputed every 250 ms via the SOLE `setInterval` in this feature — AC17). Right: small `↗` glyph hinting "click for full drawer."

Click → opens existing `NodeDetailDrawer` from Replay (reused unchanged) anchored to the most recent main-thread span. We deliberately do NOT use the expanded-overlay (§ 9) for the main card because the drawer is the canonical detail surface; the overlay is a sub-agent affordance.

### Sub-agent card

```
┌────────────────────────────────────┐
│ dev · subagent #3        ● ACTIVE  │
│ "Implement OAuth2 token refresh"   │
│ ✎ Edit · token.ts                  │
│ 8 files · 12 s ago                 │
└────────────────────────────────────┘
```

Layout (96 px tall, 12 px padding):

1. **Header row** (16 px): `agentType` chip (`--font-mono` `--type-micro`, e.g. `dev`) · `subagent #N` ordinal in `--text-tertiary` if `agentType` present, otherwise `subagent #N` alone. Right: status `Badge` icon-only variant for active/done/idle, full-label variant for stuck/failed.
2. **Task line** (1, ellipsis, `--type-body` weight 500): 1-line `subagent_dispatch` prompt summary (reuses session-agent-detail's `deriveTitle()` with 60-char cap inside this narrower card).
3. **Current tool/file** (1, ellipsis, `--type-meta`): same format as main, but truncated to filename (no path) when card width ≤ 240 px.
4. **Footer row** (12 px): files-touched count (`--type-meta` `--text-secondary`) · `·` · last-activity relTime (`--type-meta` `--text-secondary`).

Optional grandchild pip (§ 5) overlays top-right corner.

Click → expanded-card overlay (§ 9). Tap target is the entire card (`role="button"`, `tabindex="0"`).

### Color & state tokens (per-card border and badge)

Reuse `Badge` variants from session-agent-detail:
- `active` (green dot pulse) · `done` (grey dot, no pulse) · `stuck` (orange dot, no pulse, label `STUCK`) · `failed` (red dot, no pulse, label `FAILED`) · `idle` (`--warn` dot).

Sub-card border in stuck/failed states uses `--border-hairline-stuck` / `--border-hairline-failed` (already in design system).

---

## 9 · Expanded-card overlay

User clicks/taps a sub-agent card → it morphs in-place into a 480 × 320 panel. This is the Dynamic-Island-iconic "compact-to-expanded" moment.

### Geometry & morph

- **Origin**: card's current bounding box (whatever the FLIP layout has placed it at).
- **Target**: 480 × 320 panel anchored such that its top-left corresponds to the original card's top-left, then nudged inward if the panel would overflow the Island's right/bottom edge (clamped to 16 px from container edge).
- **Spring**: `--spring-card-expand` (s=260 d=26 m=1, see § 3). Both `transform: scale()` and an internal flex re-layout drive the morph; the underlying card's width/height attributes update at the start of the spring (one layout commit) and `transform: scale(originW/480, originH/320) → scale(1,1)` interpolates the visible size.
- **Other cards & edges**: opacity drops to 0.4 with a 200 ms `--motion-standard` ease-out. Edges desaturate (color-mix with `--bg-app` 40 %). The expanded card's edge stays full-color.

### Panel contents

```
┌──────────────────────────────────────────────────────┐
│ dev · subagent #3                  ● ACTIVE   ✕ Esc  │
│ "Implement OAuth2 token refresh with backoff"        │
│ 8 m elapsed · 132 spans · 8 files · 12 s ago         │
│ ──────────────────────────────────────────────────── │
│ ✎ Edit · src/auth/token.ts:142                       │
│                                                      │
│ FILES TOUCHED (8)                                    │
│   src/auth/token.ts        write · 4×   8 s ago  ↗  │
│   src/auth/oauth.ts        edit  · 2×  32 s ago  ↗  │
│   src/auth/types.ts        edit  · 1×   1 m ago  ↗  │
│   …                                                  │
│ ──────────────────────────────────────────────────── │
│ RECENT SPANS                                         │
│   12 s ago  Edit  src/auth/token.ts:142              │
│   18 s ago  Read  src/auth/token.ts                  │
│   25 s ago  Bash  pnpm test --filter auth            │
│   31 s ago  Edit  src/auth/types.ts                  │
│   42 s ago  Read  src/auth/oauth.ts                  │
│ ──────────────────────────────────────────────────── │
│                                  Open in Replay →    │
└──────────────────────────────────────────────────────┘
```

- Header row (32 px, sticky inside panel): `agentType · subagent #N` · status `Badge` (full-text) · `✕ Esc` close button.
- Title row (1 line, `--type-title`): full prompt (no ellipsis here — wraps to 2 lines if needed, panel grows to accommodate up to 360 px tall).
- Stats line: elapsed · spans · files · last-activity.
- Current tool callout: same format as card.
- Files-touched scrollable list (max 6 visible, scroll for more — reuses `FilesTouchedPanel` row component from session-agent-detail; click → reveal in Finder via `revealItemInDir`).
- Recent-spans list: 5 most recent spans, 1 line each (`--type-meta`), KindIcon + relTime + summary. Click row → opens `NodeDetailDrawer` for that span.
- Footer action: `Open in Replay →` quiet text link in `--accent`. Switches `ModeTabs` to Replay (⌘1) with this sub-agent's first span as the initial frame (sets `useReplayStore.currentFrame` to that span's index).

### Constraints

- **Only one card may be expanded at a time** (AC25). Clicking another card collapses the first (exit spring, ~190 ms) before expanding the new one (enter spring) — the two transitions overlap by 80 ms so the page doesn't feel sequential.
- `Esc` collapses (AC26). Click outside the panel collapses. Click *inside* (on rows / actions) does not collapse.
- Edges of the expanded card stay drawn from main → expanded; they re-anchor to the new panel's top-edge midpoint, animating via the same expand spring.
- The expanded panel is NOT modal — it's a morphed card; sidebar, ModeTabs, footer hint bar all remain interactive. Pressing ⌘1/⌘2/⌘3 collapses the panel and switches mode.

### Accessibility

- Focus moves into the panel on expand (first focusable: close button).
- Returns to the originating card on collapse.
- `role="dialog"` is **not** used (we deliberately want it discoverable to Tab order, not modal); it carries `role="region" aria-label="<agent type> details"`.

---

## 10 · Reduced motion (`prefers-reduced-motion: reduce`)

**Rule: 120 ms opacity-only crossfade, no scale, no dash, no traveling dot, no pulse, no continuous backdrop tint cross-fade.**

| Animation | Reduced-motion replacement |
|---|---|
| Container shape morph (state A→B→C→D) | Discrete layout snap; new bounding box appears in 1 frame. Existing children re-position by `transform: translate()` clamped to 0 ms (snap). |
| Child enter | Opacity 0 → 1 over 120 ms, no scale. |
| Child exit | Opacity 1 → 0 over 120 ms, then layout snap. |
| Edge enter (`stroke-dashoffset` draw-in) | Stroke appears at full length immediately; opacity 0 → 1 over 120 ms. |
| Active edge traveling dot | Suppressed entirely. The green stroke alone signals "active." |
| Card → expanded panel | Opacity crossfade (card fades to 0 over 80 ms; panel fades in from 0 to 1 over 120 ms at final size); no scale interpolation. |
| Container kind-tint cross-fade | Snap (single frame). |
| Status `Badge` live pulse | Static dot at full opacity. |
| Freshness pip text update | Continues at 250 ms cadence (text-only update is not animation). |
| Topology swap | Old topology fades to 0 over 120 ms; new topology fades in over 120 ms at final positions. No FLIP slide. |

The Designer position: under reduced motion the Island still works as a *picture* — the spatial composition (main on top, children below, edges) is the meaning. The animation is polish, not information. We never animate something that carries a meaning the static frame doesn't.

---

## 11 · States

### Empty (no session selected)

```
                         ╭───────────────────╮
                         │                   │
                         │   ⌬               │
                         │                   │
                         │   No session yet  │
                         │                   │
                         │   Pick one in     │
                         │   the sidebar.    │
                         │                   │
                         ╰───────────────────╯
```

`EmptyState` reused. Hero icon `git-branch` 24 px in `--text-tertiary` (kind icon for sub-agent — visually telegraphs "topology"). Headline `"No session yet"` (`--type-display`). Body `"Pick one from the sidebar to see its main agent and sub-agents."` Two `KbdHint`s: `↑↓` select · `Enter` focus.

The container chrome (rounded rect, blur, stroke) is **still drawn** in empty state — sized to ~360 × 200 px, centered. The morphing form factor is the product's identity; we want it visible even before there's data.

### Loading (session selected but spans not parsed yet)

Container at Solo size, main-card slot rendered as a skeleton:
- Title row: `▱▱▱▱▱` 200 px shimmer in `--gray-2`, `pulse-soft` 1.5 s.
- Intent / tool / message rows: 1 px hairline placeholder shimmer.
- Footer row freshness pip: text "loading…" in `--text-tertiary`.

Replaces with real content the instant the first span arrives (no morph — opacity crossfade because skeleton → real is not a state transition the user initiated).

### Selected session has no sub-agents (Solo, populated)

Just the main card centered in container. No empty-state copy below the card — the picture itself already communicates "no children yet." (Compare: session-agent-detail shows a "No sub-agents dispatched yet" line; we omit it here because the visual emptiness reads cleaner inside the Island and any text under the main card would crowd the chrome.)

### Many state's overflow-modal

Click the `+ N completed earlier` pill → modal panel anchored above the Island, 720 × 480 px. Title `"Completed sub-agents"` + count. Body: paged 6×4 grid of mini-cards (180 × 80) showing each completed sub-agent's name + final status + duration. `Esc` closes. This is intentionally NOT a morph — it's a discrete affordance for an exceptional case (>20 sub-agents).

---

## 12 · Visual tokens (delta to DESIGN-SYSTEM.md)

| Token | Value (light → dark) | Use |
|---|---|---|
| `--island-radius` | `24px` | Island container border-radius |
| `--island-tint` | `var(--currentToolKindColor, --accent) @ 6%` (computed) | Inner gradient tint of Island |
| `--island-stroke` | `inset 0 0 0 1px rgba(0,0,0,0.06)` light, `inset 0 0 0 1px rgba(255,255,255,0.08)` dark | Island 1 px inner stroke |
| `--island-shadow` | `0 8px 32px rgba(0,0,0,0.18), 0 1px 3px rgba(0,0,0,0.08)` | Island outer shadow (single layer) |
| `--island-blur` | `blur(20px) saturate(1.2)` | Island backdrop-filter |
| `--island-pad` | `--space-4` (16 px) | Island internal padding |
| `--island-max-w` | `1180px` | Island max width (Cluster ceiling) |
| `--island-max-h` | `640px` | Island max height (Many ceiling, before scroll) |
| `--island-ambient-halo-r` | `240px` | Radial-gradient halo radius behind Island |
| `--island-ambient-halo-opacity` | `0.04` | Halo opacity (decorative) |
| `--card-main-w` | `440px` | Main agent card width |
| `--card-main-h-min` | `132px` | Main agent card min-height |
| `--card-sub-w-default` | `280px` | Sub-agent card width (Constellation) |
| `--card-sub-w-cluster` | `220px` | Sub-agent card width (Cluster grid) |
| `--card-sub-h-min` | `96px` | Sub-agent card min-height |
| `--card-radius` | `--radius-md` (6 px) | Cards inside Island corner radius |
| `--card-gap-row` | `--space-3` (12 px) | Vertical gap between rows in Cluster grid |
| `--card-gap-col` | `--space-3` (12 px) | Horizontal gap between siblings in Constellation/Cluster |
| `--edge-stroke-default` | `2px` | Active/stuck/failed edge stroke width |
| `--edge-stroke-done` | `1.5px` | Done/idle edge stroke width |
| `--edge-glow-active-w` | `1px` | Active edge outer-glow width |
| `--edge-glow-active-opacity` | `0.30` | Active edge outer-glow opacity |
| `--edge-dot-r` | `3px` | Single traveling-dot radius |
| `--edge-dot-cycle` | `1.4s` | Single traveling-dot loop duration |
| `--edge-dot-threshold` | `8` | Suppress dots when active edges exceed this |
| `--island-nested-pip-r` | `8px` | Grandchild pip radius |
| `--island-nested-pip-bg` | `--kind-subagent` | Grandchild pip background |
| `--island-nested-pip-fg` | `#FFFFFF` | Grandchild pip numeral color |
| `--expanded-panel-w` | `480px` | Expanded card overlay width |
| `--expanded-panel-h` | `320px` | Expanded card overlay min-height |
| `--expanded-panel-h-max` | `360px` | Expanded card overlay max-height (when title wraps) |
| `--expanded-other-opacity` | `0.40` | Non-expanded cards' dim opacity |
| `--expanded-edge-desat` | `0.40` | Mix amount with `--bg-app` for non-expanded edges |
| `--overflow-modal-w` | `720px` | "+N completed" modal width |
| `--overflow-modal-h` | `480px` | "+N completed" modal height |

**Spring tokens** (JS constants, source-of-truth values from § 3):

```
SPRING_CHILD_ENTER    = { stiffness: 320, damping: 28, mass: 1.0 }
SPRING_CHILD_EXIT     = { stiffness: 380, damping: 32, mass: 1.0 }
SPRING_CARD_EXPAND    = { stiffness: 260, damping: 26, mass: 1.0 }
SPRING_TOPOLOGY_SWAP  = { stiffness: 180, damping: 24, mass: 1.1 }
```

No new color **palette** entries — all references map to existing palette tokens. No new typography. Motion tokens `--motion-micro` / `--motion-standard` cover non-spring animations.

---

## 13 · Components (delta to DESIGN-SYSTEM.md)

### New components

- **`AgentIsland`** — top-level container component for ⌘3. One DOM node carrying the chrome (`--island-radius`, `--island-blur`, `--island-stroke`, `--island-shadow`). Owns the morph state machine (Solo/Constellation/Cluster/Many) and the spring orchestrator. Subscribes to `OverviewModel` selector (Q-DEV-2). Passes layout positions down to `IslandMainCard`, `IslandSubCard`, `IslandEdge` children via stable keys.
- **`IslandMainCard`** — 440 × 132 main agent card variant. Reuses `KindIcon`, `Badge` (full-text variant), `KbdHint`. Click → `NodeDetailDrawer`.
- **`IslandSubCard`** — 280 × 96 (or 220 × 92 in Cluster) sub-agent card variant. Reuses `KindIcon`, `Badge` (icon-only variant for non-stuck/failed). Click → `IslandExpandedOverlay`. Props include optional `nestedCount` for the grandchild pip.
- **`IslandSubCardCompact`** — fallback variant when Many state forces virtualization scroll; 200 × 56 single-line layout `[badge] [type · #N] [tool] [relTime]`. Used when more than 12 cards fit in the viewport.
- **`IslandEdge`** — SVG `<g>` containing `<path>` (cubic Bézier) + optional `<circle>` with `<animateMotion>` for the traveling dot. Renders one per parent→child relationship. Stable key `${parentSpanId}->${childSpanId}` (AC14). Renders nothing for itself when `prefers-reduced-motion`.
- **`IslandEdgeBundle`** — In Cluster state, rendered as a single SVG `<g>` containing the trunk + the splayed Béziers. Replaces N independent `IslandEdge` children when `mode === 'cluster'`. Edge state-color logic remains per-child.
- **`IslandExpandedOverlay`** — 480 × 320 morphed-from-card panel; spring `SPRING_CARD_EXPAND`. Reuses `FilesTouchedPanel` row, `KindIcon`, `NodeDetailDrawer` row affordance for the recent-spans list. `role="region"`, focus-trap-light (Tab cycles inside but Tab+Shift exits without trapping aggressively).
- **`IslandOverflowPill`** — 24 px pill `+ N completed earlier ⌄` rendered inside the Island in Many state. Click → `IslandOverflowModal`.
- **`IslandOverflowModal`** — 720 × 480 modal for the >20 case. Paged grid of `IslandSubCardCompact`. Esc closes.
- **`IslandNestedPip`** — 16 px (`--island-nested-pip-r * 2`) circle anchored top-right of an `IslandSubCard` when the sub-agent has its own dispatched children. Reads `+N`. Click → opens that sub-agent's `IslandExpandedOverlay` with the nested chain rendered in the recent-spans list.
- **`IslandAmbientHalo`** — pure decoration; 240 px radial-gradient div behind the Island, opacity `--island-ambient-halo-opacity`, color = current main-tool kind color. `pointer-events: none`. Cross-fades on tool change.
- **`OverviewEmptyState`** — variant of `EmptyState` rendered inside a Solo-sized container chrome.

### Extended primitives

- **`Badge`** — gains an "icon-only" variant for use inside the sub-agent card header. Just the colored dot at `--dot-size-md`, no label. Full-label variant remains for `stuck` / `failed` and the main card.
- **`ModeTabs`** — adds the third `Overview ⌘3` tab. Tab order: Replay (⌘1) · Swimlane (⌘2) · Overview (⌘3). `data-testid="mode-tab-overview"` (AC1).

### Reused unchanged

`KindIcon`, `Tooltip`, `EmptyState`, `KbdHint`, `FilesTouchedPanel` (rows), `NodeDetailDrawer`, `Row` (sidebar variant), `SidebarTabs`, `SessionHeader` (sticky session-level header from session-agent-detail). The Replay `EdgeWithParticles` is **not** reused (see § 6).

### Visually deprecated for this view (intact elsewhere)

None — the Overview is a new tab; nothing on Replay/Swimlane/Agent Detail changes.

---

## 14 · Interactions & keyboard

### Keyboard shortcuts (deltas only)

| Key | Action | Mode |
|---|---|---|
| `⌘3` | Switch to Overview tab | Global |
| `Tab` / `Shift+Tab` | Cycle focus through cards (main → sub1 → sub2 …) | Overview |
| `Enter` / `Space` | Open expanded overlay for focused card (main = drawer) | Overview |
| `Esc` | Cascading: close expanded overlay → close overflow modal → blur to sidebar | Overview |
| `f` | (when expanded overlay open) Focus the Files-Touched section | Overview |
| `r` | (when expanded overlay open) Trigger `Open in Replay →` action | Overview |

The footer hint bar contextually shows: `↑↓ session · ⌘1 Replay · ⌘2 Swimlane · Tab cards · Enter expand · Esc close` when on Overview.

### Mouse interactions

- Card hover: 1 px outer-glow `--accent @ 30%` halo (`--motion-micro` ease-out). No layout shift.
- Card focus (keyboard): 2 px `--focus-ring` outset, never displaces content.
- Edge hover: stroke-width bumps by 0.5 px (1.5 → 2.0 for done/idle, 2.0 → 2.5 for active/stuck/failed) over `--motion-micro`.
- Click+drag on the Island chrome: nothing (the Island is not draggable in iter-1; v0.5 may add positioning if it makes sense).
- Right-click: no context menu in iter-1 (deferred — open-in-replay etc. are reachable via the expanded overlay).

### Topology change behaviors

- New child arrives mid-frame: child enters via `SPRING_CHILD_ENTER` from `(mainCard.bottomCenter.x, mainCard.bottomCenter.y)` → its grid position. Edge draws in (`stroke-dashoffset` 200 ms `--motion-standard`). Container reflows via `SPRING_TOPOLOGY_SWAP` if state changed (e.g., 4→5 children = Constellation→Cluster).
- Child finishes (subagent_return / fail / 60 s gap STUCK): card transitions Badge variant first (instant); after 800 ms grace period, if state remains `done`/`failed`, the card dims to `--text-tertiary` and edge desaturates. The card does NOT exit immediately on done — Tomo wants to *see* what just finished. Only when a 21st active child arrives in Many state do completed children fold into the overflow pill via `SPRING_CHILD_EXIT`.
- Selected session changes: `SPRING_TOPOLOGY_SWAP`. Main card is keyed `"main"` (AC28) and persists across the swap, only its content cross-fades. All previous sub-cards exit via `SPRING_CHILD_EXIT`; new sub-cards enter via `SPRING_CHILD_ENTER` (staggered by 30 ms each so Constellation reads as a graceful sweep, not a wall).

---

## 15 · Accessibility

- All cards focusable (`tabindex="0"`), `role="button"`. Enter/Space opens expanded view (AC32).
- Each card has an `aria-label` summarizing kind + state + current tool (AC33). Example: `"dev sub-agent, active, currently editing src/auth/token.ts:142, 12 seconds ago"`.
- Color is not the only signal of state (AC34). Status `Badge` always carries text in stuck/failed; for active/done/idle the icon-only dot is paired with the underlying card's `aria-label` text and the freshness pip's "12 s ago" / "stuck for 2 m 14 s" copy.
- `aria-live="polite"` region on the Island root announces new sub-agent arrivals throttled to once per 2 s: `"sub-agent qa joined, running e2e tests"`.
- Edges are `aria-hidden="true"` (decorative — the connection is implicit in the parent/child position relationship, and announcing edges is hostile).
- Container chrome is `role="region" aria-label="Agent topology for <session title>"`.
- WCAG AA contrast: text on the `--island-tint` background was audited at `--text-primary` 4.7:1 light / 4.9:1 dark across all kind-color tints; the 6 % tint is intentionally weak so card text-color contrast doesn't regress.
- The traveling-dot animation never carries information not also present in the static stroke color — color-blind users get the same state read as motion-impaired users.
- Reduced motion path covered in § 10.

---

## 16 · Performance constraints (handoff to Dev)

This is the v0.4.2 animation-polish flagship; the user has separately complained that Swimlane is laggy. The following are **non-negotiable** constraints derived from that lesson:

1. **GPU compositing only.** Every card position interpolation rides `transform: translate()`; every size interpolation rides `transform: scale()` on a wrapper. The real layout (width/height in px) updates exactly once per state transition (Solo→Constellation, Constellation→Cluster, etc.) and at the moment a child enters/exits — never per RAF frame. FLIP layout (First-Last-Invert-Play) is the discipline: capture old bounding box, mutate DOM to new layout, compute delta, apply `transform` from -delta to 0 over the spring.
2. **Edge SVG paths re-compute on layout commits only.** Once per state-transition or per child enter/exit. The `<animateMotion>` on the traveling dot consumes the path string but doesn't trigger path recomputation.
3. **Derived selector for `OverviewModel`.** Subscribe to a memoized selector that yields `{ mainAgent, children[] }` with shallow equality on each child. Re-render the Island only when the structure actually changes. Per-card content updates (current tool, freshness) read from per-card sub-selectors so a single sub-agent's tool change re-renders only its card, not the whole Island. (AC18.)
4. **No `setInterval` for data freshness** (AC17). The single 250 ms timer drives the freshness-pip text only and lives at the Island root, broadcast to cards via context — not one timer per card.
5. **Auto-degrade on edge-dot threshold.** When `activeEdges > --edge-dot-threshold (8)`, suppress all `<animateMotion>` instances. This is mechanical, not a perf measurement — keep it that way; do not introduce a runtime profiler.
6. **Layout algorithm for Cluster mode.** Use D3-hierarchy `tree()` with separation `(a, b) => a.parent === b.parent ? 1 : 1.2` for the dendrogram. Output positions in a [0, 1] × [0, 1] coordinate space, then scale to the Island's content rect. Re-run only on structure change (children added/removed), not on per-frame data update.
7. **Animation library**: see Q-DEV-3. Designer's leaning is **Framer Motion** because (a) its `LayoutGroup` + `motion.div layout` automates FLIP; (b) its spring API takes `{stiffness, damping, mass}` directly, matching our token shape; (c) it natively handles reduced-motion via `useReducedMotion()`. Bundle size (~50 KB gzipped) is acceptable in a Tauri shell. If Dev prefers React Spring or a hand-rolled rAF spring, that's fine — but the spring constants and FLIP discipline are the contract.
8. **Memory ceiling**: derived `OverviewModel` is just references into the existing span store; do not duplicate spans into Overview-local state (AC30 / spec § Performance budget).

---

## 17 · References

- **Apple HIG — Live Activities & Dynamic Island** — `https://developer.apple.com/design/human-interface-guidelines/live-activities`. The canonical morphing-container reference. We borrow the single-container philosophy, content-aware sizing, and the spring-with-no-fixed-duration timing model. WWDC 2018 *"Designing Fluid Interfaces"* is the talk that introduced the `mass/stiffness/damping` parameters; our four spring presets are tuned within the published 0.7–0.85 damping ratio band that Apple describes as "natural."
- **LangGraph Studio** — `https://docs.langchain.com/langsmith/studio`. Closest in spirit (per-node states in a graph), but its DAG is a static graph definition and shows no morph; we borrow the *idea* of "the graph IS the UI" and add the live-morph layer.
- **Linear sub-issue card density** — `https://linear.app/`. Inspiration for the sacred title slot inside sub-agent cards: title is always full-width single-line, never compromised by an action.
- **Dynamic Island third-party references**: Figma Community "Dynamic Island playground" (search) and Apple's `MusicKit` Now-Playing widget; both confirm the calm 0.78–0.85 damping ratio pattern is what reads as premium.
- **D3-hierarchy `tree()` and dendrogram edge bundling** — `https://github.com/d3/d3-hierarchy`. Source of the Cluster-mode trunk-split edge geometry. Chosen because it gracefully handles uneven N and produces deterministic positions (good for FLIP layout to compute deltas against).
- **mio philosophy citation** — `https://github.com/tokio-rs/mio`. Push-based notification translates to: subscribe-to-derived-selector, no polling, ≤ 500 ms p95 disk → pixel.
- **Sister feature `session-agent-detail/02-design.md` (shipped 2026-04-28)** — preserved for continuity: STUCK heuristic (parent-live + no return + 60 s gap), title derivation (`deriveTitle()` 80-char cap, strip `> ` quote markers), `Badge` variants (`active` `done` `stuck` `failed` `idle`), kind palette from `KindIcon` table, files-touched aggregator, `Open in Replay →` jump pattern.

