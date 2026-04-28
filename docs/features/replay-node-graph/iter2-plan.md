# Replay Node Graph — Iteration 2 (Animated Flow) Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the animated 4-lane Flow view as the default Replay surface, sharing the iter-1 store/playhead/drawer untouched, and re-promote Replay to be the default app mode.

**Architecture:** Canvas 2D primary surface + lightweight SVG overlay for native `<animateMotion>` particles, lazy-loaded Framer Motion for ActivePulse/camera tween. New code lives under `src/replay/flow/`. Iter-1 TimelineView and GraphView remain unchanged; only `ReplayShell.tsx` and `ReplayToolbar.tsx` learn the third view, and the store gains `'flow'` to its `ReplayView` union.

**Tech Stack:** React 19 + TS, Zustand (existing), Canvas 2D + SVG, Framer Motion (new, lazy), Vitest + jsdom, Bun.

---

## File Structure

**New files (`src/replay/flow/`):**
- `lanes.ts` — pure: `getLaneForKind(k)`, `LANE_LABELS`, lane x-fractions.
- `subagentBands.ts` — pure: depth math + OKLCH hue-shift, cap-3 chip helper.
- `demoLoop.ts` — pure: 30-s baked Span[] for empty corpus (9 beats).
- `useFlowCamera.ts` — camera state: pan x, defer during band-open, reset.
- `FlowCanvas.tsx` — Canvas 2D primary surface + rAF loop + SVG overlay.
- `FlowNode.tsx` — drawing helpers per kind (used by FlowCanvas).
- `EdgeWithParticles.tsx` — bezier + 3 SVG circles `<animateMotion>`.
- `ActivePulse.tsx` — Framer Motion concentric ring (lazy import).
- `MiniTimelineStrip.tsx` — 3-tier renderer.
- `AgentFlowToolbar.tsx` — speed pills (0.25/0.5/1/2/4/8) + 3-way view toggle + restart + reset-camera.
- `CurrentStepPanel.tsx` — header + reused `<NodeBody>` + visual-system footer.
- `FlowView.tsx` — composition: lane labels strip, FlowCanvas, MiniTimelineStrip, CurrentStepPanel.

**Extracted shared component:**
- `src/replay/NodeBody.tsx` — lifted from `NodeDetailDrawer.tsx`'s internal switch so both drawer and CurrentStepPanel reuse it.

**Modified files:**
- `src/styles/tokens.css` — append iter-2 Flow tokens.
- `src/replay/store.ts` — extend `ReplayView` to include `'flow'`; default `view: 'flow'`.
- `src/replay/frame.ts` — extend `SPEED_PRESETS` to `[0.25, 0.5, 1, 2, 4, 8]`.
- `src/replay/ReplayShell.tsx` — mount `FlowView` for `view==='flow'`; rework keyboard.
- `src/replay/ReplayToolbar.tsx` — 3-way segmented control (Flow/Timeline/Graph).
- `src/replay/NodeDetailDrawer.tsx` — replace internal NodeBody with `<NodeBody/>` import.
- `src/replay/replay.css` — Flow-specific styles.
- `src/App.tsx` — default centerMode to `'replay'` (localStorage `agent-viz.mode`); ⌘1 = Replay, ⌘2 = Swimlane.
- `src/replay/ModeTabs.tsx` — re-order so Replay appears first.

**Tests (`tests/`):** 10 new files (see Tasks 12–21).

---

## Task 1: Install Framer Motion

**Files:** `package.json`, `bun.lockb`

- [ ] **Step 1:** `cd /Users/mengxionghan/workspace/agent-viz && bun add framer-motion`
- [ ] **Step 2:** Verify version pinned: `bun pm ls | grep framer-motion`
- [ ] **Step 3:** Confirm typecheck still passes: `bun run typecheck`
- [ ] **Step 4:** Commit nothing yet — Lead handles commits at feature boundaries.

---

## Task 2: Add iter-2 design tokens

**Files:** Modify `src/styles/tokens.css` (append to `:root` and `[data-theme='dark']` blocks).

- [ ] **Step 1:** Append the Flow lane palette, edge tokens, replay surface, kind-skill-replay, particle, and motion tokens listed in `02-design.md` §"Iteration 2 Animated Flow extensions". Concrete additions (light root):

```css
/* —— Replay iter-2 (Animated Flow) —— */
--replay-canvas-bg: #0A1F24;
--lane-user:  #1B2F33;
--lane-main:  #182B30;
--lane-rsn:   #1A2D31;
--lane-tool:  #16282D;
--lane-label-fg: #9CB3B8;
--replay-glow-active: 0 0 0 4px rgba(120, 209, 224, 0.45);
--replay-opacity-past: 0.25;
--replay-fade-in-duration: 400ms;
--replay-pulse-duration: 1600ms;
--replay-camera-pan-duration: 200ms;
--replay-band-open-duration: 400ms;
--replay-easing-cubic-out: cubic-bezier(0.2, 0.7, 0.2, 1);
--edge-call:        #6CA2FF;
--edge-result:      #4ED1B0;
--edge-result-fail: #FF6B6B;
--edge-reason:      #B58DFA;
--edge-user:        #F5C16C;
--edge-dispatch:    #FFAE6B;
--edge-return:      #88E0B5;
--edge-default:     #4D6166;
--particle-lead: rgba(255, 255, 255, 0.95);
--particle-mid:  rgba(255, 255, 255, 0.55);
--particle-tail: rgba(255, 255, 255, 0.25);
--particle-cycle: 0.8s;
--kind-skill-replay: #CB75F4;
--current-step-panel-w: 380px;
--current-step-header-h: 72px;
--mini-timeline-strip-h: 40px;
--lane-label-strip-h: 32px;
--flow-node-radius: 6px;
--flow-cluster-chip-h: 18px;
```

- [ ] **Step 2:** Run `bun run typecheck` — must pass (CSS isn't typechecked but ensures build still ingests tokens).
- [ ] **Step 3:** No test for pure tokens; visual proof comes via real-shell screenshot.

---

## Task 3: Extend SPEED_PRESETS to 6 entries (TDD)

**Files:** Modify `src/replay/frame.ts`. Test: extend `tests/replay.frame.test.ts`.

- [ ] **Step 1 (RED):** Add a test asserting `SPEED_PRESETS` includes `0.25` and `8`, and `speedToFps(0.25) === 2`.

```ts
import { SPEED_PRESETS, speedToFps } from '../src/replay/frame';
it('speed 0.25 yields 2 fps; presets cover 0.25..8', () => {
  expect(SPEED_PRESETS).toEqual([0.25, 0.5, 1, 2, 4, 8]);
  expect(speedToFps(0.25)).toBe(2);
  expect(speedToFps(8)).toBe(64);
});
```

- [ ] **Step 2:** Run `bun test tests/replay.frame.test.ts` → expect FAIL.
- [ ] **Step 3 (GREEN):** Edit `src/replay/frame.ts`:

```ts
export const SPEED_PRESETS = [0.25, 0.5, 1, 2, 4, 8] as const;
```

- [ ] **Step 4:** Re-run test → PASS. Run `bun run typecheck`. Existing keyboard shortcut `if (k >= '1' && k <= '5')` in ReplayShell is now narrower than presets — Task 9 widens it.

---

## Task 4: Extend ReplayView to include 'flow' (TDD)

**Files:** Modify `src/replay/store.ts`. Test: new `tests/replay.flow.store.test.ts`.

- [ ] **Step 1 (RED):**

```ts
import { useReplayStore } from '../src/replay/store';
it("default view is 'flow'", () => {
  expect(useReplayStore.getState().view).toBe('flow');
});
it("setView('flow') is a no-op-safe identity assignment", () => {
  useReplayStore.getState().setView('flow');
  expect(useReplayStore.getState().view).toBe('flow');
});
```

- [ ] **Step 2:** Run → FAIL (default still `'timeline'`).
- [ ] **Step 3 (GREEN):** In `store.ts`:

```ts
export type ReplayView = 'flow' | 'timeline' | 'graph';
// ...
view: 'flow',
```

- [ ] **Step 4:** Re-run all tests under `tests/replay.*` — fix any test that hard-coded `view: 'timeline'` in `setState({...})` reset blocks (e.g., `replay.graphView.test.tsx` resets that don't pass view; only update if the test explicitly relies on default being `'timeline'`). Add `view: 'flow'` to any existing reset block that originally did not specify view.

---

## Task 5: Pure module — `lanes.ts` (TDD)

**Files:** Create `src/replay/flow/lanes.ts`. Test: `tests/replay.flow.lanes.test.ts`.

- [ ] **Step 1 (RED):** Write test for all 19 kinds:

```ts
import { getLaneForKind, LANE_LABELS } from '../src/replay/flow/lanes';
import type { AgentActionKind } from '../src/types/agent';

it('maps every AgentAction kind to one of 4 lanes', () => {
  const cases: Array<[AgentActionKind, 'user'|'main'|'reason'|'tool']> = [
    ['user_message', 'user'],
    ['assistant_text', 'main'],
    ['assistant_thinking', 'reason'],
    ['todo_update', 'reason'],
    ['skill_invoke', 'reason'],
    ['file_read', 'tool'],
    ['file_edit', 'tool'],
    ['file_write', 'tool'],
    ['bash', 'tool'],
    ['grep', 'tool'],
    ['glob', 'tool'],
    ['web_fetch', 'tool'],
    ['web_search', 'tool'],
    ['mcp_tool_call', 'tool'],
    ['hook_fired', 'tool'],
    ['tool_other', 'tool'],
    ['subagent_dispatch', 'main'],
    ['subagent_return', 'main'],
    ['unknown', 'tool'],
  ];
  for (const [k, lane] of cases) expect(getLaneForKind(k)).toBe(lane);
  expect(LANE_LABELS).toEqual(['USER INPUT', 'MAIN AGENT', 'REASONING', 'TOOLING']);
});
```

- [ ] **Step 2:** Run → FAIL (file doesn't exist).
- [ ] **Step 3 (GREEN):** Create `src/replay/flow/lanes.ts`:

```ts
import type { AgentActionKind } from '../../types/agent';

export type Lane = 'user' | 'main' | 'reason' | 'tool';
export const LANES: readonly Lane[] = ['user', 'main', 'reason', 'tool'];
export const LANE_LABELS = ['USER INPUT', 'MAIN AGENT', 'REASONING', 'TOOLING'] as const;
/** Lane center positions as fractions of viewport width (sum != 1; widths in LANE_WIDTHS). */
export const LANE_X_FRACTIONS: Record<Lane, number> = {
  user: 0.09, main: 0.34, reason: 0.59, tool: 0.84,
};
export const LANE_WIDTHS: Record<Lane, number> = {
  user: 0.18, main: 0.32, reason: 0.18, tool: 0.32,
};

export function getLaneForKind(k: AgentActionKind): Lane {
  switch (k) {
    case 'user_message': return 'user';
    case 'assistant_text':
    case 'subagent_dispatch':
    case 'subagent_return': return 'main';
    case 'assistant_thinking':
    case 'todo_update':
    case 'skill_invoke': return 'reason';
    default: return 'tool';
  }
}
```

- [ ] **Step 4:** Run test → PASS. `bun run typecheck`.

---

## Task 6: Pure module — `subagentBands.ts` (TDD)

**Files:** Create `src/replay/flow/subagentBands.ts`. Test: `tests/replay.flow.subagentBands.test.ts`.

- [ ] **Step 1 (RED):** Test depth cap and hue shift formula:

```ts
import { hueShiftForBand, MAX_VISIBLE_DEPTH, computeDeeperChip } from '../src/replay/flow/subagentBands';

it('caps visible depth at 3', () => {
  expect(MAX_VISIBLE_DEPTH).toBe(3);
});
it('hue shift = +12° per sibling, +24° per depth, mod 360', () => {
  expect(hueShiftForBand(0, 0)).toBe(0);
  expect(hueShiftForBand(0, 1)).toBe(12);
  expect(hueShiftForBand(1, 0)).toBe(24);
  expect(hueShiftForBand(1, 2)).toBe(24 + 24);
  expect(hueShiftForBand(15, 0)).toBe(360 % 360); // wraps
});
it('chip shows when depth > MAX_VISIBLE_DEPTH', () => {
  expect(computeDeeperChip(2)).toBeNull();
  expect(computeDeeperChip(3)).toBeNull();
  expect(computeDeeperChip(5)).toEqual({ deeperBy: 2, label: '↳ +2 deeper' });
});
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3 (GREEN):** Create:

```ts
export const MAX_VISIBLE_DEPTH = 3;
export function hueShiftForBand(depth: number, siblingIdx: number): number {
  return (depth * 24 + siblingIdx * 12) % 360;
}
export function computeDeeperChip(actualDepth: number): { deeperBy: number; label: string } | null {
  if (actualDepth <= MAX_VISIBLE_DEPTH) return null;
  const deeperBy = actualDepth - MAX_VISIBLE_DEPTH;
  return { deeperBy, label: `↳ +${deeperBy} deeper` };
}
```

- [ ] **Step 4:** Test → PASS.

---

## Task 7: Pure module — `demoLoop.ts` (TDD)

**Files:** Create `src/replay/flow/demoLoop.ts`. Test: `tests/replay.flow.demoLoop.test.ts`.

- [ ] **Step 1 (RED):**

```ts
import { buildDemoSpans, DEMO_DURATION_MS, DEMO_BEAT_COUNT } from '../src/replay/flow/demoLoop';
it('produces a 30s, 9-beat synthetic session', () => {
  const spans = buildDemoSpans();
  expect(DEMO_DURATION_MS).toBe(30_000);
  expect(DEMO_BEAT_COUNT).toBe(9);
  expect(spans.length).toBe(9);
  expect(spans[0].action.kind).toBe('user_message');
  expect(spans[spans.length - 1].action.kind).toBe('assistant_text');
  expect(spans[spans.length - 1].timestamp - spans[0].timestamp).toBe(30_000);
  // Beats include the canonical kinds the design specifies:
  const kinds = spans.map((s) => s.action.kind);
  for (const k of ['user_message','assistant_thinking','file_read','file_edit','bash','assistant_text']) {
    expect(kinds).toContain(k);
  }
});
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3 (GREEN):** Implement:

```ts
import type { Span, AgentAction } from '../../types/agent';

export const DEMO_DURATION_MS = 30_000;
export const DEMO_BEAT_COUNT = 9;
const T0 = 0;

const BEATS: Array<{ at: number; action: AgentAction }> = [
  { at: 0,      action: { kind: 'user_message', text: 'Refactor api handler', isMeta: false } },
  { at: 2_000,  action: { kind: 'assistant_thinking', text: 'Plan: read, locate, edit, verify' } },
  { at: 5_000,  action: { kind: 'todo_update', todos: [
    { content: 'Read handler', status: 'in_progress', activeForm: 'Reading' },
    { content: 'Edit + test', status: 'pending', activeForm: null },
  ] } },
  { at: 8_000,  action: { kind: 'file_read', filePath: 'src/api.ts' } },
  { at: 12_000, action: { kind: 'grep', pattern: 'function handler' } },
  { at: 16_000, action: { kind: 'file_edit', filePath: 'src/api.ts', replaceAll: false, diff: '@@ -1 +1 @@\n-old\n+new' } },
  { at: 20_000, action: { kind: 'bash', command: 'bun test', timedOut: false, exitCode: 0 } },
  { at: 26_000, action: { kind: 'skill_invoke', skillName: 'verification-before-completion', args: {} } },
  { at: 30_000, action: { kind: 'assistant_text', text: 'Done — handler refactored and tests pass.' } },
];

export function buildDemoSpans(): Span[] {
  return BEATS.map((b, i) => ({
    id: `demo-${i}`,
    sessionId: 'demo',
    timestamp: T0 + b.at,
    isSidechain: false,
    action: b.action,
    raw: {},
  }));
}
```

- [ ] **Step 4:** Test → PASS.

---

## Task 8: NodeBody extraction (no behavior change)

**Files:** Create `src/replay/NodeBody.tsx`. Modify `NodeDetailDrawer.tsx` to import from it.

- [ ] **Step 1:** Open `src/replay/NodeDetailDrawer.tsx`, locate the internal `NodeBody` function and its helpers (`safeJson`, `fmtRel`, kind-specific subcomponents `FileEditBody`, `BashBody`, `McpBody`, `TodoBody`). Move all of them verbatim into a new `src/replay/NodeBody.tsx`, exporting `NodeBody` (default) plus the helpers as named exports. Keep the lazy-`DiffViewer` dynamic import inside the new module so consumers don't pay for it eagerly.
- [ ] **Step 2:** In `NodeDetailDrawer.tsx`, replace the inline definition with `import NodeBody from './NodeBody';` and delete the dead code.
- [ ] **Step 3:** `bun run typecheck` → must pass.
- [ ] **Step 4:** Run existing drawer tests (`bun test`) → must stay green.

---

## Task 9: ReplayShell — mount FlowView + new keymap (TDD on keymap)

**Files:** Modify `src/replay/ReplayShell.tsx`. Test: `tests/replay.flow.shell.keymap.test.tsx`.

- [ ] **Step 1 (RED):**

```tsx
import { fireEvent, render } from '@testing-library/react';
import { ReplayShell } from '../src/replay/ReplayShell';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

beforeEach(() => {
  useReplayStore.getState().enterReplay('s', 's', buildDemoSpans(), 0);
  useReplayStore.getState().setView('flow');
});

it('F/T/G keys switch view discretely', () => {
  render(<ReplayShell onOpenChildSession={async () => null} />);
  fireEvent.keyDown(window, { key: 't' });
  expect(useReplayStore.getState().view).toBe('timeline');
  fireEvent.keyDown(window, { key: 'g' });
  expect(useReplayStore.getState().view).toBe('graph');
  fireEvent.keyDown(window, { key: 'f' });
  expect(useReplayStore.getState().view).toBe('flow');
});

it('keys 1..6 select speeds 0.25..8', () => {
  render(<ReplayShell onOpenChildSession={async () => null} />);
  fireEvent.keyDown(window, { key: '1' });
  expect(useReplayStore.getState().speed).toBe(0.25);
  fireEvent.keyDown(window, { key: '6' });
  expect(useReplayStore.getState().speed).toBe(8);
});
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3 (GREEN):** In `ReplayShell.tsx`:
   - Add a lazy `const FlowView = lazy(() => import('./flow/FlowView'))` (Task 11 creates the file; this task currently leaves it stubbed — see step 4).
   - Replace the `view === 'timeline' ? <TimelineView/> : <GraphView/>` ternary with a switch:

   ```tsx
   {view === 'flow' ? <Suspense fallback={null}><FlowView /></Suspense>
     : view === 'timeline' ? <TimelineView />
     : <GraphView />}
   ```

   - Replace the keyboard handler block:

   ```ts
   if (k >= '1' && k <= '6') {
     const presets: Speed[] = [0.25, 0.5, 1, 2, 4, 8];
     setSpeed(presets[Number(k) - 1]);
     return;
   }
   if (k === 't') { setView('timeline'); return; }
   if (k === 'g') { setView('graph'); return; }
   if (k === 'f') { setView('flow'); return; }
   if (k === '0') { setCurrentFrame(0); return; }
   ```

- [ ] **Step 4:** Until Task 11, create a placeholder `src/replay/flow/FlowView.tsx` exporting `export default function FlowView() { return <div data-testid="flow-view-placeholder"/>; }` so the lazy import resolves. Run keymap test → PASS.

---

## Task 10: ReplayToolbar — 3-way view + new speeds

**Files:** Modify `src/replay/ReplayToolbar.tsx`. Optional snapshot test omitted; visual covered by real-shell screenshot.

- [ ] **Step 1:** Update the speed pill `.map` to iterate the 6-entry SPEED_PRESETS (already wired via the constant — no logic change beyond removing any 5-element assumptions if present).
- [ ] **Step 2:** Replace the 2-state view toggle (`Timeline`/`Graph`) with a 3-state segmented control:

```tsx
{(['flow','timeline','graph'] as const).map((v) => (
  <button
    key={v}
    className={`view-pill${view === v ? ' active' : ''}`}
    data-active={view === v}
    onClick={() => setView(v)}
  >{v[0].toUpperCase()+v.slice(1)}</button>
))}
```

- [ ] **Step 3:** `bun run typecheck` + `bun test` (no breaks).

---

## Task 11: FlowView composition + leaf components

This is the largest task; split into 11a–11g. Each sub-step has a test where it carries logic; Canvas-render correctness is validated by the real-shell screenshot.

### 11a — `useFlowCamera.ts`
- [ ] Implement `useFlowCamera({ centerX, deferMs })` returning `{ panX, jumpTo(x), reset() }`. Pure-JS animation via rAF (~200ms cubic-out). Defer `jumpTo` calls during a band-open window of `deferMs` (400 ms default).
- [ ] Test (`tests/replay.flow.camera.test.ts`) using fake timers: assert `jumpTo(100)` while `deferring=true` queues until release.

### 11b — `EdgeWithParticles.tsx`
- [ ] Render `<svg>` containing a `<path d=…>` (cubic bezier with curvature 0.25 on the longer axis) and 3 `<circle r="5"|"3"|"2">` each wrapping `<animateMotion dur=…s repeatCount="indefinite" begin="0s|-0.15s|-0.3s">` with `<mpath xlinkHref="#…"/>`. `dur = 0.8 / playbackSpeed`.
- [ ] Test (`tests/replay.flow.particles.test.tsx`) with `@testing-library/react`: render with `speed=1` then `speed=2`; assert the three `animateMotion` `dur` attributes shift accordingly. Assert begin offsets `0s, -0.15s, -0.3s`.

### 11c — `MiniTimelineStrip.tsx`
- [ ] Choose tier by `frames.length`: `≤400` ticks, `400<n<1200` adaptive bucketing (bucket size = ceil(n/400)), `≥1200` 4-band heatmap by lane. Render an SVG of width=container.
- [ ] Test (`tests/replay.flow.miniStrip.test.tsx`): assert tier output via `data-tier` attribute (`'ticks'|'buckets'|'heatmap'`) at boundaries n=399/400/1199/1200.

### 11d — `ActivePulse.tsx`
- [ ] Lazy: `const motion = await import('framer-motion').then(m => m.motion)`. Render two concentric `motion.circle` with `transition={{ type: 'spring', stiffness: 150, damping: 18 }}`, scale 1→1.6 in 1.6s.
- [ ] Smoke test — render with a fake span; assert mount.

### 11e — `FlowNode.tsx` (drawing helper, not component)
- [ ] Export `drawFlowNode(ctx, node, state)` that draws a rounded rect + kind icon (uses pre-loaded HTML `<img>` glyph map; for tests we don't paint — the function returns the bounds it would draw and exits early when `ctx == null`). State: `'past'|'active'|'future-fading'|'future'`.
- [ ] Test (`tests/replay.flow.drawNode.test.ts`): pass `ctx=null`, assert returned bounds for a known node.

### 11f — `CurrentStepPanel.tsx`
- [ ] Composes header (kind icon + label + frame n / total + breadcrumb chip if nested) + `<NodeBody span={…}/>` + footer ("step n of N · t=…s").
- [ ] Test (`tests/replay.flow.currentStep.test.tsx`): mount with a `file_edit` span; assert NodeBody renders the FileEdit body container.

### 11g — `FlowCanvas.tsx` + `FlowView.tsx`
- [ ] FlowView mounts: `<LaneLabelStrip/>`, `<FlowCanvas/>`, `<MiniTimelineStrip/>`, `<CurrentStepPanel/>`. Canvas paints lane backgrounds + nodes via rAF; SVG overlay renders only the active edge with particles. Empty corpus: substitute `buildDemoSpans()` and play once.
- [ ] Replace the placeholder default export from Task 9 with the real composition.
- [ ] Test (`tests/replay.flow.canvas.test.tsx`): render with 3 demo spans; assert `data-testid="flow-canvas"` mounts, `data-testid="lane-label-USER INPUT"` exists, `data-testid="lane-label-TOOLING"` exists.

---

## Task 12: ReplayShell wiring — mode default + ⌘1/⌘2 (TDD)

**Files:** Modify `src/App.tsx`, `src/replay/ModeTabs.tsx`. Test: `tests/app.modeDefault.test.tsx`.

- [ ] **Step 1 (RED):** assert that on first mount with empty localStorage, `centerMode === 'replay'`.
- [ ] **Step 2:** Change `useState<CenterMode>` default initializer to:

```ts
() => {
  const url = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('mode') : null;
  if (url === 'replay' || url === 'swimlane') return url;
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('agent-viz.mode');
    if (saved === 'replay' || saved === 'swimlane') return saved as CenterMode;
  }
  return 'replay';
}
```

- [ ] **Step 3:** `useEffect` to persist `centerMode` to localStorage.
- [ ] **Step 4:** Add ⌘1/⌘2 handlers in the existing global `onKey`.
- [ ] **Step 5:** Update ModeTabs to render Replay first.
- [ ] **Step 6:** Test → PASS.

---

## Task 13: Shared-store invariant (Ship-bar gate 7) — CRITICAL

**Files:** New `tests/replay.sharedStore.invariant.test.tsx`.

- [ ] **Step 1:** Write the test:

```tsx
import { render } from '@testing-library/react';
import { ReplayShell } from '../src/replay/ReplayShell';
import { useReplayStore } from '../src/replay/store';
import { buildDemoSpans } from '../src/replay/flow/demoLoop';

it('switching view preserves currentFrame, selectedSpanId, speed, bookmarks, breadcrumb', () => {
  const spans = buildDemoSpans();
  const st = useReplayStore.getState();
  st.enterReplay('s', 's', spans, 0);
  st.setCurrentFrame(4);
  st.setSelected(spans[4].id);
  st.setSpeed(2);
  st.addBookmark(2, 'B2');
  st.pushBreadcrumb({ sessionId: 'child', label: 'child' });
  render(<ReplayShell onOpenChildSession={async () => null} />);
  for (const v of ['flow','timeline','graph','flow'] as const) {
    useReplayStore.getState().setView(v);
    const s = useReplayStore.getState();
    expect(s.currentFrame).toBe(4);
    expect(s.selectedSpanId).toBe(spans[4].id);
    expect(s.speed).toBe(2);
    expect(s.bookmarks.get('s')?.find(b => b.frame === 2)?.label).toBe('B2');
    expect(s.breadcrumb.length).toBe(2);
  }
});
```

- [ ] **Step 2:** Run → must PASS without modifying any view component (the store is shared by construction). If this fails, the implementation has a fork — fix the offending component.

---

## Task 14: Run full verification suite

- [ ] `bun run typecheck` — clean.
- [ ] `bun test` — all green; ≥10 new tests in `tests/replay.flow.*` and `tests/replay.sharedStore.invariant.test.tsx`.
- [ ] `cd src-tauri && cargo check` — clean (no Rust changes expected, but mandated by spec).
- [ ] `bun run build` — production bundle builds; eyeball framer-motion chunk ≤ ~50 KB gz.

---

## Task 15: Real-shell screenshots (binding gate)

- [ ] Launch `bun run tauri dev` (background).
- [ ] Wait for window. Use macOS `screencapture -l <windowId>` (or AppleScript helper) on the live Tauri window with session `agent-jobs/de8f05d9` selected:
  - `iter2-real-shell-flow-default.png` — Flow loaded, paused at frame 0.
  - `iter2-real-shell-flow-active.png` — mid-playback, ActivePulse visible on a tooling node.
  - `iter2-real-shell-flow-subagent-stack.png` — nested band depth ≥ 2, deeper-chip visible.
- [ ] Save under `docs/features/replay-node-graph/screenshots/`.

---

## Task 16: Documentation

- [ ] Append `## Iteration 2 — animated Flow` section to `docs/features/replay-node-graph/03-tech.md`: components built, files touched, framer-motion bundle delta, frame-time on 3000-span session, deferred items.
- [ ] Append a handoff entry to `docs/features/replay-node-graph/HANDOFFS.md` summarizing Dev → QA.

---

## Self-Review Pass

- ✅ Spec coverage: 4 lanes, 19 kinds, particles, pulse, sub-agent stacking, mini-strip 3-tier, demo loop, default Replay, shared store invariant, kind-skill-replay token, new speeds — all covered by Tasks 2–13.
- ✅ No placeholders, every step actionable.
- ✅ Type consistency: `Lane`, `ReplayView`, `Speed` aligned across tasks.
- ✅ TDD discipline kept on store/lanes/bands/demo/shell-keymap/invariant.
