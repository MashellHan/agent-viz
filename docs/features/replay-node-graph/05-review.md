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
