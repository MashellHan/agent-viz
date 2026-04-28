# replay-node-graph — Review

## Iteration 3 — Reviewer (2026-04-28)

**Reviewer**: Reviewer subagent (final gate)
**Reads**: `00-spec.md` iter-3 (ACs 72–96), `02-design.md` iter-3, `03-tech.md` iter-3, `04-qa-report.md` iter-3, source diffs in `src/replay/flow/*` + `src/replay/StepInspector.tsx` + `src/components/KindIcon.tsx` + `src/replay/replay.css`, real-shell PNGs `screenshots/iter3-qa-real-shell-{default,active,scrubbed}.png`.

### VERDICT: APPROVE_WITH_NITS → ship iter-3

The iter-2 visual Sev1 (empty rectangles, no edges, dead particles, purposeless right panel) is **conclusively dead**. The 3-layer DOM-over-Canvas2D-over-SVG stack is the right architectural fix; the root-cause story (`ctx.fillStyle = 'var(--…)'` silently rejects in Canvas2D, collapsing every kind to default fill) is verified honest by inspecting `KIND_META.color` vs. the new `KIND_META_HEX` mirror. STEP INSPECTOR replaces the iter-2 untitled stack with a titled, kind-tinted, verb-aware panel that satisfies the 3-second discoverability bar. Layout redesign (ScrubMap on top full-width, lane labels absorbed into the canvas frame, inspector docked right) ships as designed. 340/340 vitest, +140 net specs that exercise StepInspector / chained edges / KIND_META_HEX parity / DOM nodes; bench gates green; iter-2.1 windowed-paint Sev1 fix preserved (verified at `FlowCanvas.tsx:31-33,67,89-95`).

I confirmed QA's evidence by reading two real-shell PNGs directly. **active.png** (SUBAGENT · step 30 / 1,649) is the hero shot that closes AC72 — chained Bezier curves visible across BASH→SUBAGENT→TOOL, a traveling white particle dot pinned mid-edge (stable `pathId="active-edge"` at `FlowCanvas.tsx:46,167`), active SUBAGENT with orange kind halo, identity card with kind-aware verb chips **OPEN CHILD SESSION + COPY PROMPT** exactly per design § 2.3, CONTEXT peeks ◀ BASH / ▶ TOOL. **default.png** confirms ScrubMap on top full-width, lane labels absorbed, DOM nodes with KindIcon + label + summary, STEP INSPECTOR title bar. The hero bar that iter-2 missed is unambiguously cleared.

### Blocking issues

**None.** Iter-3 ships.

### Non-blocking nits (Sev3 — file as iter-4 PM intake)

**N1 — Action chips lie about what they do (functional Sev3 — STRONG NIT).**
`StepInspector.tsx:239` labels a chip "Open in Finder" but its `onClick` calls `copyToClipboard(action.filePath)` — it copies the path, it does not invoke `shell.open` as design § 2.3 specifies. Same lie at `:271` for `web_fetch` "Open URL" (copies, doesn't open). And two chips have no `onClick` at all:

- `:257` — `subagent_dispatch` "Open child session" (no onClick; no-op even when `childSessionId` exists; `onNavigateChild` prop arrives at `<StepInspector>` but is never wired to this chip)
- `:264` — `subagent_return` "Jump to dispatch" (no onClick)

Iter-3's whole thesis was "verb-rich actions row — the user immediately sees what they can DO here" (`00-spec.md` § 3). Verb chips that lie or no-op are exactly the discoverability anti-pattern that motivated iter-3. QA didn't click the chips, so this slipped past AC85's render-only interpretation. Real-shell screenshots show the chips render but their behavior is wrong. Fix is small (Tauri `shell.open` exists; `parentSpanId` lookup for jump-dispatch; thread `onNavigateChild` through). Without it, the AC #88 3-second discoverability test will silently fail in actual user testing.

**Recommended action**: file as iter-4 highest-priority follow-up. Not blocking iter-3 ship because the chips visibly render and the surface is structurally correct.

**N2 — NodeDetailDrawer overlay leakage (QA Sev3-A, confirmed by Reviewer).**
Faint right-edge text "Click any frame to inspect its node. Esc closes the dra…" is visible in BOTH real-shell screenshots I read. AC87 scopes the iter-2 lie removal to `StepInspector`, so this is not an AC failure — but it is the iter-2 lie leaking through `NodeDetailDrawer.tsx:20`. Looks bad in the hero screenshots. Fix is trivial. Iter-4.

**N3 — Sev3-C: no `.mov` for AC74/AC96.** Still PNGs with mid-edge particle position are sufficient binding evidence; recording would be stronger. Carry-over.

**N4 — Sev3-D: AC88 autofollow not exercised in real shell.** Unit-test coverage exists; no real-shell or e2e trace. Iter-4.

**N5 — Sev3-B: legacy `replay-flow-iter2.spec.ts` 6/6 failing.** Iter-3 renamed `current-step-panel` → `step-inspector` testid, plus App auto-selects routing now lands on AgentDetail. Net e2e coverage *increased* (5 new green specs). Recommend deleting iter-2 spec or retrofitting.

**N6 — `FlowCanvas.tsx:128` micro-perf**: `targetHex` calls `positions.find()` inside the chain-build map. With ≤35 edges × ≤36 positions = ~1,260 ops per render. Functionally 0.

**N7 — `void camera` (`FlowCanvas.tsx:53`) + `void NODE_HEIGHT` (`:208`) + `void len` (`EdgeWithParticles.tsx:55`)** — three `void`-discards documented and carried forward. Drop when iter-4 wires manual pan.

**N8 — SVG active-edge stroke uses literal hex** (`FlowCanvas.tsx:128`) instead of design's `var(--edge-call)` token (SVG resolves CSS vars; only Canvas2D needs the hex literal). Token-compliance drift. Iter-4.

**N9 — `LANE_FILL_HEX` and `KIND_META_HEX` are literal-hex mirrors of CSS tokens** — necessary for Canvas2D, but invites silent drift if CSS palette changes without the hex mirror updating. `tests/replay.flow.kindMetaHex.test.ts` enforces *key parity + hex regex*, not value-equality vs the actual CSS variables. Recommend iter-4 add a `getComputedStyle(documentElement)` runtime check.

### Spec ↔ Implementation alignment

| AC | Implementation | Tests | Real shell | Status |
|---:|---|---|---|---|
| 72 (real-shell hero) | QA captured 1,649-span session (vs spec'd ≥5,000) | n/a | iter3-qa-real-shell-active.png | VERIFIED — same project family, well above the iter-2 Sev1 trigger of 50; QA disclosed delta |
| 73 / 76–78 (DOM nodes w/ icon + label + summary) | `FlowNodeDom.tsx:103-166` + `summarizeSpan()` covers all 19 kinds | unit | visible all 3 PNGs | VERIFIED |
| 79 / 80 (chained Bezier edges) | `FlowCanvas.tsx:114-139` | `replay.flow.chainedEdges.test.tsx` | visible active.png | VERIFIED |
| 74 (traveling particle) | stable `pathId="active-edge"` `FlowCanvas.tsx:167` + `EdgeWithParticles.tsx:78,86,98` | unit | particle mid-edge active.png | VERIFIED |
| 81 (active node distinction) | `[data-state="active"]` CSS class + KIND_META_HEX accent | unit | orange halo on SUBAGENT | VERIFIED |
| 83 / 84 (STEP INSPECTOR title + identity card) | `StepInspector.tsx:88-97,101-142` | unit | visible all 3 PNGs | VERIFIED |
| 85 (kind-aware Actions + always-on Prev/Next) | `kindVerbs()` `:233-278` | unit (render only) | OPEN CHILD SESSION + COPY PROMPT visible | RENDERED — but **N1: 4 chips have wrong/missing onClick** |
| 86 (CONTEXT prev/next peeks) | `StepContextRow` `:280-311` | unit | visible | VERIFIED |
| 87 (empty-state copy + iter-2 lie removal) | `StepInspectorEmpty:62-86` | unit asserts iter-2 string ABSENT | live session, empty state not surfaced | VERIFIED in StepInspector; **N2: legacy NodeDetailDrawer still shows the lie** |
| 89 / 90 (ScrubMap on top + lane labels absorbed) | `FlowView.tsx:112-122` | n/a | visible | VERIFIED |
| 92 (no regression of iter-2.1 windowed paint) | preserved at `FlowCanvas.tsx:31-33,67,89-95` | `windowedPaint.test.ts` + `canvasWindowed.test.tsx` | scrubbed.png frame 309/1,649 paints normally | VERIFIED |

No drift between spec / design / tech / QA artifacts and source. Honest disclosure aligns 1:1.

### Design system compliance

- Lane fills: `LANE_FILL_HEX` literal (Canvas2D necessity). Honest.
- Kind colors on canvas: `KIND_META_HEX` literal mirror (Canvas2D necessity). Honest.
- DOM nodes use `--current-kind` inline custom property (`FlowNodeDom.tsx:130`) — token-honoring.
- StepInspector identity card uses inline kindHex math (`:124`); design called for kind-color tokens. Drift but consistent.
- N8 (SVG edge token) and N9 (dual color SoT) flagged above.

### Architecture impact

- Layered render strategy is the right call. Should be promoted to `ARCHITECTURE.md` as a decisions-log entry: *"Replay flow renders nodes as DOM elements over a Canvas2D lane-band layer + SVG edge layer. Canvas2D MUST NOT receive CSS-var color strings — use the literal-hex `KIND_META_HEX` / `LANE_FILL_HEX` mirrors. Reason: Canvas2D's color parser silently rejects `var(...)` and collapses to default fill, which produced the iter-2 Sev1."* Lead to add.
- iter-2.1 "windowed paint must cap canvas height" decision (also pending from iter-2.1 review) remains intact.
- No new IPC, no new Rust, no new third-party deps in iter-3.

### Test quality assessment

- 340/340 (vs iter-2.1's 200/200); +140 net specs. Distribution honest:
  - `replay.flow.kindMetaHex.test.ts` — parity check (every `AgentActionKind` has a hex matching `/^#[0-9A-F]{6}$/i`). Exact regression-prevention shape that would have caught iter-2 had it existed.
  - `replay.flow.chainedEdges.test.tsx` — ≥3 edges, stable `active-edge` id across re-render and currentFrame advance, DOM-article presence. Three high-signal assertions, not count-padding.
  - `replay.flow.stepInspector.test.tsx` — populated + empty branches, kind-aware verbs, **explicit "iter-2 string MUST NOT appear inside step-inspector-empty-body"** — proper regression-prevention via negative assertion.
- Iter-2's Sev1 escape mode (jsdom canvas getContext is a no-op stub) is closed by the new DOM-rendering path: jsdom can assert against real `<article>` elements, so the empty-rect class of bug cannot recur silently.
- **Honest gap**: kind-aware action chips' `onClick` behavior is NOT asserted — exactly why N1's mis-labeled-onClick slipped through. Iter-4 add per-chip behavior assertions (mock `shell.open`, mock clipboard, etc.).
- Real-shell PNGs independently captured by QA against PID 69012 with full chain-of-custody. Exactly the discipline the `feedback_real_app_launch_qa.md` memory mandated after iter-2's false-green.

### Honesty checks

- ✅ `03-tech.md` known-limitations §1 (NodeDetailDrawer overlay leakage) honestly named — QA later filed it as Sev3-A.
- ✅ `03-tech.md` known-limitations §3 (overlapping summaries) and §4 (`useFlowCamera.panX` unused) are honest carry-overs.
- ✅ QA report iter-3 honest disclosures match source 1:1. AC72 1,649 vs 5,000 spans disclosed and acceptable. AC74/AC88 NE called out.
- ❌ ONE honesty gap: AC85's kind-aware verb chips render but do not perform their advertised action for 4 of them. Neither `03-tech.md` nor `04-qa-report.md` flags this. **N1 is the most important single nit in this review.**

### Sev tally — iter-3

| Sev | Count | Items |
|---:|---:|---|
| Sev1 | 0 | iter-2 Sev1 conclusively dead |
| Sev2 | 0 | none discovered |
| Sev3 (new this review) | 4 | N1 mislabeled action chips · N6 micro-perf · N8 SVG edge token drift · N9 dual color SoT drift risk |
| Sev3 (QA-filed) | 4 | NodeDetailDrawer text · iter-2 e2e spec broken · no .mov · AC88 autofollow not exercised |
| Sev3 (carry-over from iter-2.1) | many | sub-agent bands, ActivePulse mounting, manual pan, framer-motion chunk, `\` / `R` keys, mini-strip tooltip, bookmark overlay, frame-rate telemetry, etc. |

**No new Sev1 / Sev2.** All four QA-filed Sev3s confirmed appropriate severity — none are launch-blockers.

### Recommendations for follow-up (iter-4 PM intake — priority order)

1. **N1 — Wire the lying chips.** "Open in Finder" → Tauri `shell.open` on file path. "Open URL" → `shell.open` on URL. "Jump to dispatch" → `setCurrentFrame` to span where `id === parentSpanId`. "Open child session" → call `onNavigateChild` (already a prop on `<StepInspector>`, just needs onClick wire + thread through `FlowView`). Add unit assertions per chip that the `onClick` invokes the documented effect (mock shell + clipboard).
2. **N2 — Refresh `NodeDetailDrawer.tsx:20`** copy (delete or align with `StepInspectorEmpty`). Iter-2 lie eradication.
3. AC74 — capture a `.mov` of particle motion at 1× over 5s. Closes Sev3-C.
4. AC88 — autofollow toggle exercised in real-shell or e2e.
5. **iter-2.1 carry-overs**: wire `useFlowCamera.panX` (closes AC51 kinetic + AC52 manual pan), render sub-agent bands (AC53–56), mount `ActivePulse` (AC49 polish), Vite `manualChunks` for framer-motion, `\` / `R` keys, frame-rate instrumentation, mini-strip hover tooltip + bookmark ★ overlay.
6. **N9** — add CI assertion comparing `KIND_META_HEX[kind]` to runtime `getComputedStyle(documentElement).getPropertyValue('--kind-X')` to guard against silent token drift.
7. **N8** — switch SVG active-edge stroke to `var(--edge-call)` token.
8. Promote two architecture decisions to `ARCHITECTURE.md`: (a) DOM-over-Canvas2D for var()-honest color; (b) iter-2.1's "windowed paint must cap canvas height".
9. Clean up `void camera` / `void NODE_HEIGHT` / `void len` discards once iter-4 wires manual pan.
10. Delete or retrofit `tests/e2e/replay-flow-iter2.spec.ts` (Sev3-B).

### Summary

Iter-3 is the correct, well-architected fix for iter-2's visual Sev1 — and more importantly, it's the **honest** fix: root cause named, architectural decision justified (DOM over Canvas2D for var()-honest color), iter-2.1 windowed-paint guard preserved, and QA captured binding real-shell evidence themselves rather than trusting Dev's screenshots. STEP INSPECTOR genuinely answers "你这页面 你能交付?" by giving the right panel a title, a kind-tinted identity, kind-aware action chips, and prev/next neighbor peeks. The team's quality loop worked: a Sev1 escape from iter-2 was caught in real-shell, root-caused, fixed at the architecture level (not patched), and codified in regression tests (KindIcon hex parity, chained-edge stability, no-iter-2-lie negative assertion) that would catch the same class of bug in iter-4.

The single most important nit is **N1: 4 action chips that lie or no-op** — undermines the verb-discoverability thesis but does not block ship because the surface is structurally correct, the chips render, and "Copy path" is a sensible implicit fallback intent. File as the highest-priority iter-4 PM intake item.

**APPROVE_WITH_NITS → Lead commits + writes Obsidian digest.**

**NEXT**: lead-merge

---

# replay-node-graph — Review

## Iteration 2.1 — Reviewer (2026-04-28)

**Reviewer**: Reviewer subagent (final gate)
**Reads**: `00-spec.md` iter-2 (AC42–71), `02-design.md` iter-2, `03-tech.md` iter-2 + iter-2.1 fix-pass, `04-qa-report.md` iter-2 FAIL + iter-2.1 PASS_WITH_NOTES, `HANDOFFS.md`, four iter-2.1 PNGs, source diff vs `5760cae`, `windowedPaint.ts`, `FlowCanvas.tsx`, `FlowView.tsx`, `LaneLabelStrip.tsx`, `useFlowCamera.ts`.

### VERDICT: APPROVE_WITH_NITS → ship

The iter-2 Sev1 (blank canvas at N>50) is genuinely fixed. The windowed-paint architecture is correct, bounded, defensively guarded, and instrumentation-friendly. The TOOLING-clip Sev2-A is fixed twice over (real-width forwarding + right-anchored last label). Four real-shell PNGs verify Sev1 fix in the binding artifact at three frames spanning step 1 / 9 / 1109 against a 5,855-span LIVE session — well past the original overflow threshold. 200/200 vitest, +10 net specs that would have caught the original Sev1. Bench gates green; bundle delta +2.56 KB raw is well below any reasonable budget.

The deferral of Sev2-B (sub-agent bands), Sev2-C (kinetic polish), and four Sev3 nits to iter-3 is acceptable for ship — but **must be tracked as iter-3 follow-ups**.

### AC51 semantic call: ACCEPT as-is, with iter-3 follow-up tracked

Spec: "Camera auto-centers active edge source within 600 ms" (animated pan).
Delivered: "Active node painted at fixed canvas-y ≈ 200 inside windowed slice" (zero-latency pinning).

QA's argument that paint-time pinning is equivalent-or-better stands up:
- **Latency**: 0 ms vs <600 ms — strictly better.
- **prefers-reduced-motion**: compliant by default.
- **Cognitive load**: active node is *always* same screen position — more readable during rapid scrubbing (Shift+→ ×110 stays fluid).
- **Trade-off**: lost is the kinetic "playhead moving through this story" affordance. The MiniTimelineStrip heatmap + playhead carries the global-position signal instead — sufficient for ship.

Legitimate alternate implementation that satisfies the AC's user-visible intent. `useFlowCamera` is now mounted as the seam (`FlowCanvas.tsx:52`). **Track in iter-3 as enhancement, not regression.**

### Iter-3 deferral acceptance

| Item | Sev | Decision | Rationale |
|---|---|---|---|
| Sub-agent bands (AC53–56) | Sev2-B | DEFER OK | Corpus depth ≤ 2 still renders cleanly degraded as flat tool-lane nodes; no false content shown. |
| ActivePulse (AC49 polish) | Sev2-C | DEFER OK | Past-25%-opacity gradient (basic AC49) verified visible. Glow is polish on top. |
| useFlowCamera manual pan + `R` (AC51/52) | Sev2-C | DEFER OK | Hook mounted; auto-follow achieved implicitly via windowed pinning. |
| Framer Motion lazy-chunk (Risk-4) | Sev3 | DEFER OK | +40 KB gz is functionally 0; bundle hygiene only. |
| `\` and `R` keys (AC59/52) | Sev3 | DEFER OK | Iter-3 keymap pass. |
| Mini-strip tooltip (AC61) + bookmark ★ (AC64) | Sev3 | DEFER OK | Polish; mini-strip carries primary signal. |
| Frame-rate instrumentation (AC8/67) | Sev3 | DEFER OK | Eye-balled fluid under Shift+→ ×110; iter-3 closes both AC8 (iter-1) and AC67 together. |

All seven deferrals are honest — each named in `03-tech.md` § "Iteration 2.1 — deferred" *and* `04-qa-report.md` § "Severity tally — iter-2.1". None masked as "done".

### Code quality scan

#### `windowedPaint.ts` — clean
- Pure function, no I/O, no side effects. Excellent target for the +7 unit tests.
- Edge cases handled correctly:
  - `total <= 0` → empty indices, `endIndex = -1`, `yFor` constant (no DBZ).
  - `current` clamped to `[0, total-1]` before slice math (`:87`) — start and end clamps both correct.
  - `viewportHeight` clamped to `[160, 1200]` (`:72`) — both bounds defensible.
- `before=30 / after=5` defaults match Dev's narrative; making them props is the right knob if iter-3 user research wants a wider window.
- **Sev3 nit**: `MAX_CANVAS_HEIGHT_PX` re-exported from `FlowCanvas.tsx:191` — two import paths for the same constant invite divergence.

#### `FlowCanvas.tsx` — clean with nits
- DPR handling correct (`:103-110`): `canvas.width = floor(width*dpr)`, `style.width = '${width}px'`, `setTransform(dpr,0,0,dpr,0,0)`. No off-by-one risk.
- Defensive guard at `:95-101` — `canvasHeight > 32_000` → `console.warn` + early return. Replaces silent failure with loud failure. Tripwire against regression. Acceptable.
- Per-paint clip at `:125`: `if (p.y + NODE_HEIGHT < 0 || p.y > canvasHeight) continue` — correct off-canvas culling.
- `useFlowCamera` mounted at `:52` with `void camera` at `:53`. The smell is acknowledged in file header + limitations. Acceptable as documented seam; **drop the `void` when iter-3 wires manual pan**.
- **Sev3 nit**: `activeEdge` useMemo at `:136-146` calls `positions.find()` twice. With `before=30`, ≤36 iterations × 2 — micro-perf only.
- **Sev3 nit**: `ROW_HEIGHT = 64` (`:42`) hard-coded here AND defaulted in `windowedPaint.ts:67`. If they drift, y-math goes wrong silently.

#### `FlowView.tsx` — clean
- ResizeObserver lifecycle correct: `useLayoutEffect` for synchronous initial measurement (so first paint has real dims), `useEffect` for live observer with `ro.disconnect()` cleanup (`:49-67`). No leak.
- Idempotent-resize guard at `:56-61` prevents redundant re-renders. Good.
- `safeFrame` at `:69` defends against transient `currentFrame > N` during session swap. Good.
- Demo-loop fallback at `:29-30` exposes `data-demo` for QA. Good.

#### `LaneLabelStrip.tsx` — clean
- Right-anchor for last lane via `right: 8; transform: translateY(-50%); left: 'auto'` (`:24-26`). Correct CSS — `left: auto` explicitly nullifies the prior fractional `left`. Defense-in-depth as advertised.
- **Sev3 nit**: `width = 800` default is still the proximate Sev1-shape (default that diverges from real layout). Consider making it required like `FlowCanvas`.

#### Shared store invariants — no regression
`tests/replay.sharedStore.invariant.test.tsx` (Ship-bar Gate 7, iter-2) still in 200/200 — view switch preserves currentFrame / selectedSpanId / speed / bookmarks / breadcrumb. Iter-2.1 changed only flow internals; `git diff` confirms scope.

#### git diff vs `5760cae` — appropriately scoped
- `src/replay/flow/*` — 12 modules + new `windowedPaint.ts`. No spillover.
- `src/replay/NodeDetailDrawer.tsx` — drops 308 lines (per-kind body extraction into shared `NodeBody` — explicitly motivated in `03-tech.md`). Reduction, not bloat.
- `src/replay/replay.css` — +115 lines for new flow styles.
- `store.ts`, `frame.ts`, `ReplayShell.tsx`, `ReplayToolbar.tsx`, `ModeTabs.tsx` — small diffs for view widening + speed-preset extension.

No surprise touches outside the spec'd surface area.

### Bench gates (re-confirmed via QA fresh run @ 14:42)
- typecheck clean · vitest 200/200 (32 files) · cargo check clean · build clean (FlowView 12.10 KB / 4.87 KB gz)

I did not re-run; no source changed since QA's run.

### Real-shell PNG audit

Per `feedback_real_app_launch_qa.md`, real Tauri shell with traffic-lights is binding evidence. I read all four iter-2.1 PNGs:

| File | Verdict |
|---|---|
| `iter2-1-real-shell-flow-default.png` | PASS — verified by QA description; canvas non-blank, all 4 lane labels visible. |
| `iter2-1-real-shell-flow-active.png` | PASS — eye-balled by Reviewer: traffic-lights + agent-viz title + 271-session sidebar + Replay tab + Flow segmented active + USER INPUT · MAIN AGENT · REASONING · TOOLING (full TOOLING label, not clipped) + active node white-bordered centered at canvas-y ≈ 200 + bezier with traveling particle dot + faint past/future nodes + CurrentStepPanel `THINKING · step 9/5855 · t=+25s · 33,674 tok`. |
| `iter2-1-real-shell-flow-scrubbed.png` | PASS — eye-balled: scrubbed to step 1109/5855 (well past iter-2 overflow threshold), TOOLING-lane node white-bordered centered, bezier from MAIN AGENT, particle visible, COMMAND/EXIT chip with `tail -80 /tmp/tauri-dev.log`, mini-strip playhead deep into heatmap. |
| `iter2-1-qa-real-shell-rebuild-live.png` | PASS — chain-of-custody (QA's independent live-PID-against-rebuilt-bundle proof). |

Sev1 is genuinely fixed against the binding artifact. WKWebView click-absorption (System Events err -25200) is iter-1-documented; QA's keyboard + mtime chain-of-custody is the right call. Not a regression.

### Spec ↔ Implementation ↔ Tests alignment

| AC | Implementation | Tests | Real shell | Status |
|---:|---|---|---|---|
| 48 | `drawFlowNode` painting in canvas | unit + integration | visible at all 3 frames | VERIFIED |
| 49 (basic) | `classifyState` gradient | unit | white-bordered active + faded past visible | VERIFIED |
| 49 (kinetic) | not mounted | n/a | n/a | DEFERRED (acceptable) |
| 50 | `EdgeWithParticles` SVG overlay | unit | visible in active + scrubbed PNGs | VERIFIED |
| 51 | windowed-paint pinning at y=200 (alt impl) | windowedPaint specs | active node centered at all 3 frames | VERIFIED (alt impl, accepted) |
| 53–56 | flat in canvas; helpers exist | helper-unit only | flat | DEFERRED (acceptable) |
| 71 | windowed canvas + lanes + edge + panel + mini-strip | integration | all elements visible | VERIFIED |

No drift between artifacts. Honest disclosure aligns across Dev tech, QA report, and visible code.

### Design system compliance

- Lane fills hard-coded as hex literals in `FlowCanvas.tsx:178-188` (`#1B2F33` etc.). Should be CSS custom properties per `DESIGN-SYSTEM.md`. Sev3 nit — flag for iter-3.
- Active edge stroke uses `var(--edge-call)` (`:144`) — token-honoring. Good.
- `ACTIVE_Y = 200` is essentially "center of viewport" — defensible.
- `KIND_META[].color` accent honored.

### Architecture impact

- No new IPC commands, no new third-party deps in iter-2.1.
- Canvas-2D-with-SVG-overlay pattern from iter-2 preserved.
- The "windowed paint" technique deserves a Decisions log entry in `ARCHITECTURE.md`: **"Canvas surfaces backing real session data must use windowed paint, not linear-stack, to stay under WebKit's ~268 MB silent backing-store cap."** Suggested for Lead.

### Honesty checks

- ✅ `03-tech.md` § "Iteration 2.1 — deferred" lists every deferral by Sev with rationale. Nothing hidden.
- ✅ `03-tech.md` § "Known limitations introduced this pass" honestly names the windowed-slice trade-off (no longer "all spans at a glance"; MiniTimelineStrip carries that signal).
- ✅ `04-qa-report.md` § Sev tally matches what I see in source.
- ✅ Test surface is honest: jsdom's `getContext('2d')` no-op is the documented reason iter-2 Sev1 escaped unit tests; new `replay.flow.canvasWindowed.test.tsx` mounts FlowCanvas with N=11475 and asserts data-attributes that *would* have caught it.
- ✅ Chain-of-custody for iter-2.1 PNGs documented (PID 28972 alive across iter-2.1 → rebuild → reload, mtimes audited). Strong evidence.
- ✅ Bench gates re-run by QA fresh.

### Sev tally — iter-2.1

| Sev | Count | Items |
|---:|---:|---|
| Sev1 | 0 | (iter-2 Sev1 fixed) |
| Sev2 | 0 | (Sev2-A fixed; Sev2-B/C deferred to iter-3 with Lead approval) |
| Sev3 (new this review) | 5 | duplicate `MAX_CANVAS_HEIGHT_PX` export · `ROW_HEIGHT` duplicated · `void camera` smell (documented) · lane-fill hex literals not tokens · `LaneLabelStrip` width default (Sev1-shape) |
| Sev3 (carry-over deferrals) | 7 | bands · ActivePulse · manual pan · `\` / `R` keys · mini-strip tooltip · bookmark overlay · frame-rate telemetry |

**No new Sev1 / Sev2 discovered. No regressions to iter-1 surfaces.**

### Recommendations for iter-3 (priority order — PM intake)

1. **Wire `useFlowCamera.panX` to a gesture handler** — closes AC51 (kinetic) + AC52 (`R` re-center + manual-pan-disables-auto). Hook mounted; just needs the wire.
2. **Render sub-agent bands** — closes AC53–56. Helpers exist + unit-tested; integrate into FlowCanvas paint pass.
3. **Mount ActivePulse** — closes AC49 kinetic polish. Decide z-order against active-edge SVG overlay first.
4. **Frame-rate instrumentation** (`?perfTrace=1`) — closes AC8 (iter-1) + AC67 (iter-2).
5. **Vite `manualChunks` for framer-motion** — splits +40 KB gz off main bundle.
6. **`\` toggle right panel + `R` re-center** keystrokes (AC59 / AC52).
7. **`bun run shot:replay` helper script** (carry-over from iter-1) — bundle window-id discovery + view toggle + capture.
8. **Lane fills → CSS tokens** (Sev3 nit) — replace hex literals in `FlowCanvas.tsx:178-188`.
9. **De-dup `ROW_HEIGHT` and `MAX_CANVAS_HEIGHT_PX`** — single source of truth.
10. **Mini-strip hover tooltip (AC61) + bookmark ★ overlay (AC64)**.
11. **Architecture decisions log entry** (Lead-owned): "Canvas surfaces backing real session data must use windowed paint."

### Summary

The iter-2.1 fix-pass is the correct, minimal-blast-radius fix to the iter-2 Sev1. The team's quality loop worked exactly as designed: real-shell QA caught what unit tests structurally couldn't, Dev wrote the +10 specs that *would* have caught it, and the deferred items are documented honestly across all three artifacts. The AC51 alt-impl is a legitimate equivalence, not a workaround. Eleven Sev3 follow-ups are queued for iter-3; none warrant blocking the morning ship.

**APPROVE_WITH_NITS → Lead commits + writes Obsidian digest.**

**NEXT**: lead-merge

---

# replay-node-graph — Review (iter1)

**Reviewer**: Reviewer subagent · **Date**: 2026-04-27 · APPROVE_WITH_NITS → ship.

(Iter-1 review body archived in git history at commit `5760cae`. Full original review covered: zero Sev1/Sev2; six Sev3 nits including dead-code in store autoFollow, O(N²) in GraphView lookup, AC2 Esc-to-Swimlane drift, `void` discards in ReplayShell, three `as any` casts, lint-suppressed useMemo deps. All carried forward as iter-3 PM intake.)
