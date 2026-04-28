# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-flow-iter2.spec.ts >> replay-flow-iter2: AC verification >> AC69+AC70 (Ship-bar Gate 7 mirror): F→T→G→F preserves frame & selection
- Location: tests/e2e/replay-flow-iter2.spec.ts:90:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForSelector: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-testid=flow-view]') to be visible

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 5 · 2 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Active" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Active
        - generic [ref=e11]: "2"
      - tab "Idle" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Idle
        - generic [ref=e14]: "2"
      - tab "Ended" [ref=e15] [cursor=pointer]:
        - generic [ref=e16]: Ended
        - generic [ref=e17]: "1"
    - listbox "Sessions" [ref=e19]:
      - option "session live Refactor the jq lexer to be allocation-free, please. cc jq-rewrite /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago" [selected] [ref=e20] [cursor=pointer]:
        - generic [ref=e21]:
          - generic "session live" [ref=e22]:
            - generic [ref=e24]: LIVE
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e25]: Refactor the jq lexer to be allocation-free, please.
          - 'generic "source: claude-code" [ref=e26]': cc
        - generic "/Users/dev/code/jq-rewrite" [ref=e27]: jq-rewrite
        - generic [ref=e28]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago
      - option "session live (no preview) cc brand-new /Users/dev/work/brand-new · 0 spans · 1s ago" [ref=e29] [cursor=pointer]:
        - generic [ref=e30]:
          - generic "session live" [ref=e31]:
            - generic [ref=e33]: LIVE
          - generic "No first-user-message preview yet" [ref=e34]: (no preview)
          - 'generic "source: claude-code" [ref=e35]': cc
        - generic "/Users/dev/work/brand-new" [ref=e36]: brand-new
        - generic [ref=e37]: /Users/dev/work/brand-new · 0 spans · 1s ago
  - main [ref=e38]:
    - generic [ref=e39]:
      - button "Flow" [ref=e40] [cursor=pointer]
      - button "Overview" [ref=e41] [cursor=pointer]
    - generic [ref=e42]:
      - generic [ref=e43]:
        - generic [ref=e44]:
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e45]: Refactor the jq lexer to be allocation-free, please.
          - generic "session active" [ref=e46]:
            - generic [ref=e47]: ACTIVE
        - generic [ref=e48]:
          - generic [ref=e49]: /Users/dev/code/jq-rewrite
          - text: · feat/jq-v2
      - generic [ref=e50]:
        - generic [ref=e51]:
          - generic [ref=e52]: MAIN AGENT
          - generic "main agent active" [ref=e53]:
            - generic [ref=e54]: ACTIVE
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e55]
      - group "sub-agent status filter" [ref=e56]:
        - generic [ref=e57]: SUB-AGENTS
        - generic [ref=e58]:
          - button "0 active" [ref=e59] [cursor=pointer]:
            - generic [ref=e61]: 0 active
          - button "1 done" [ref=e62] [cursor=pointer]:
            - generic [ref=e64]: 1 done
          - button "0 failed" [ref=e65] [cursor=pointer]:
            - generic [ref=e67]: 0 failed
          - button "0 stuck" [ref=e68] [cursor=pointer]:
            - generic [ref=e70]: 0 stuck
        - generic [ref=e71]: 1 total
      - article "sub-agent Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e74]:
        - generic [ref=e75]:
          - generic [ref=e77]: DONE
          - generic [ref=e78]: dev
          - generic [ref=e79]: 4m 49s ago
        - generic "Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e80]
        - generic [ref=e81]: Implement zero-copy lexer for jq using &str slices and document the lifetime story.
        - button "Open in Replay →" [ref=e83] [cursor=pointer]
      - region "Files touched" [ref=e84]:
        - generic [ref=e85]:
          - generic [ref=e86]: FILES TOUCHED
          - generic [ref=e87]: (2)
        - list [ref=e88]:
          - listitem [ref=e89]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e90]
            - generic [ref=e92]: write
            - generic [ref=e93]: 4m ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e94] [cursor=pointer]: ↗
          - listitem [ref=e95]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e96]
            - generic [ref=e98]: edit
            - generic [ref=e99]: 4m ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e100] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e101]:
        - generic [ref=e103]: main
  - complementary [ref=e105]:
    - complementary "Inspector" [ref=e106]:
      - separator [ref=e107]
      - generic [ref=e108]:
        - generic [ref=e109]:
          - heading "Inspector" [level=2] [ref=e110]
          - navigation "Breadcrumb" [ref=e111]:
            - generic [ref=e112]: jq-rewrite
          - button "Collapse inspector" [ref=e113] [cursor=pointer]:
            - img [ref=e114]
        - generic [ref=e116]: Auto-following · step 1
      - generic [ref=e117]:
        - generic [ref=e118]:
          - img [ref=e119]
          - generic [ref=e122]: USER
          - generic [ref=e123]: step 1 / 19
          - generic [ref=e124]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e125]
        - generic [ref=e126]: 6:41:58 PM · +00:00
      - generic [ref=e128]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e129]:
        - generic [ref=e130]: ACTIONS
        - generic [ref=e131]:
          - button "Copy text" [ref=e132] [cursor=pointer]:
            - generic [ref=e133]: 📋
            - generic [ref=e134]: Copy text
          - button "Previous step" [disabled] [ref=e135] [cursor=pointer]: ◀
          - button "Next step" [ref=e136] [cursor=pointer]: ▶
      - generic [ref=e137]:
        - generic [ref=e138]: CONTEXT
        - generic [ref=e139]:
          - generic [ref=e140]:
            - generic [ref=e141]: ◀
            - generic [ref=e142]: no prev step
          - generic [ref=e143]:
            - generic [ref=e144]: ▶
            - generic [ref=e145]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e146]
  - contentinfo [ref=e147]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e148]:
      - generic [ref=e149]: "Selection: USER"
      - generic [ref=e150]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e151]: ↑↓ navigate
    - generic [ref=e152]: Enter open
    - generic [ref=e153]: ⌘R rescan
    - generic [ref=e154]: ⌘⇧D theme
    - generic [ref=e155]: ⌘B inspector
    - generic [ref=e156]: Space play
    - generic [ref=e157]: ← → step
    - generic [ref=e158]: T toggle view
    - generic [ref=e159]: / search
    - generic [ref=e160]: 5 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * QA validation suite for replay-node-graph (iter-2 — animated 4-lane Flow).
  3   |  *
  4   |  * Closes Dev Risk-5 ("no Flow Playwright e2e"). Drives the Vite-served React
  5   |  * bundle with the same Tauri-IPC mock as iter-1 specs. Real-shell screenshots
  6   |  * captured separately with `screencapture` are the binding evidence; this
  7   |  * suite is supplementary AC verification (covers AC42–71).
  8   |  *
  9   |  * Coverage map (selected):
  10  |  *   AC42 — cold launch defaults to Replay tab
  11  |  *   AC45 — ⌘1 / ⌘2 switch tabs
  12  |  *   AC46 — lane labels USER INPUT · MAIN AGENT · REASONING · TOOLING
  13  |  *   AC58 — CurrentStepPanel renders (NodeBody shared)
  14  |  *   AC60 — mini-timeline strip renders
  15  |  *   AC65 — `0` restarts to frame 0
  16  |  *   AC66 — `1`–`6` set speed presets
  17  |  *   AC69 — F / T / G shares state (Ship-bar Gate 7 mirror)
  18  |  *   AC70 — view-switcher segmented control reflects state
  19  |  */
  20  | import { test, expect } from '@playwright/test';
  21  | import path from 'node:path';
  22  | import { fileURLToPath } from 'node:url';
  23  | 
  24  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  25  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  26  | const SHOTS = path.resolve(__dirname, '../../docs/features/replay-node-graph/screenshots');
  27  | 
  28  | async function focusBody(page: import('@playwright/test').Page) {
  29  |   await page.locator('body').click({ position: { x: 5, y: 5 } });
  30  | }
  31  | 
  32  | test.describe('replay-flow-iter2: AC verification', () => {
  33  |   test.beforeEach(async ({ page }) => {
  34  |     await page.addInitScript({ path: MOCK_PATH });
  35  |   });
  36  | 
  37  |   test('AC42+AC46: cold launch shows Flow view by default with 4 lane labels', async ({ page }) => {
  38  |     await page.goto('/?mode=replay');
  39  |     await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
  40  |     await page.waitForSelector('[data-testid=flow-view]', { timeout: 5000 });
  41  |     await page.waitForSelector('[data-testid=lane-label-strip]', { timeout: 3000 });
  42  |     const labels = await page.locator('[data-testid^=lane-label-]').allTextContents();
  43  |     // Lane labels normalized to upper-case in the strip.
  44  |     const joined = labels.join(' | ').toUpperCase();
  45  |     expect(joined).toContain('USER');
  46  |     expect(joined).toContain('MAIN');
  47  |     expect(joined).toContain('REASONING');
  48  |     expect(joined).toContain('TOOLING');
  49  |   });
  50  | 
  51  |   test('AC58+AC60: CurrentStepPanel + mini-timeline render in Flow view', async ({ page }) => {
  52  |     await page.goto('/?mode=replay');
  53  |     await page.waitForSelector('[data-testid=flow-view]', { timeout: 5000 });
  54  |     await expect(page.locator('[data-testid=current-step-panel]')).toBeVisible();
  55  |     await expect(page.locator('[data-testid=mini-timeline-strip]')).toBeVisible();
  56  |   });
  57  | 
  58  |   test('AC66: 1..6 set speed presets [0.25..8x]', async ({ page }) => {
  59  |     await page.goto('/?mode=replay');
  60  |     await page.waitForSelector('[data-testid=replay-shell]');
  61  |     await focusBody(page);
  62  |     // 5 → 4x
  63  |     await page.keyboard.press('5');
  64  |     await page.waitForTimeout(120);
  65  |     const fourActive = await page.locator('[data-testid=speed-4]').evaluate((el) => el.classList.contains('active'));
  66  |     expect(fourActive).toBe(true);
  67  |     // 1 → 0.25x
  68  |     await page.keyboard.press('1');
  69  |     await page.waitForTimeout(120);
  70  |     const quarterActive = await page.locator('[data-testid="speed-0.25"]').evaluate((el) => el.classList.contains('active'));
  71  |     expect(quarterActive).toBe(true);
  72  |   });
  73  | 
  74  |   test('AC65: `0` restarts currentFrame to 0', async ({ page }) => {
  75  |     await page.goto('/?mode=replay');
  76  |     await page.waitForSelector('[data-testid=flow-view]');
  77  |     await focusBody(page);
  78  |     await page.keyboard.press('ArrowRight');
  79  |     await page.keyboard.press('ArrowRight');
  80  |     await page.keyboard.press('ArrowRight');
  81  |     await page.waitForTimeout(120);
  82  |     await page.keyboard.press('0');
  83  |     await page.waitForTimeout(120);
  84  |     // After restart the playhead should be at left edge of the strip — strip-playhead x ≈ 0.
  85  |     const x = await page.locator('[data-testid=strip-playhead]').first().getAttribute('x1');
  86  |     // Strip uses computed width; x at frame 0 is ~0 (or very small offset).
  87  |     expect(Number(x)).toBeLessThan(20);
  88  |   });
  89  | 
  90  |   test('AC69+AC70 (Ship-bar Gate 7 mirror): F→T→G→F preserves frame & selection', async ({ page }) => {
  91  |     await page.goto('/?mode=replay');
> 92  |     await page.waitForSelector('[data-testid=flow-view]');
      |                ^ Error: page.waitForSelector: Test timeout of 30000ms exceeded.
  93  |     await focusBody(page);
  94  |     // Move playhead to a known frame.
  95  |     for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowRight');
  96  |     await page.waitForTimeout(100);
  97  |     // F → T: switch to Timeline.
  98  |     await page.keyboard.press('t');
  99  |     await page.waitForSelector('[data-testid=timeline-view]', { timeout: 3000 });
  100 |     // Toolbar segmented control reflects timeline state.
  101 |     const tHasActive = await page.locator('[data-testid=view-timeline]').evaluate((el) => el.classList.contains('active'));
  102 |     expect(tHasActive).toBe(true);
  103 |     // T → G.
  104 |     await page.keyboard.press('g');
  105 |     await page.waitForSelector('[data-testid=graph-view]', { timeout: 3000 });
  106 |     const gHasActive = await page.locator('[data-testid=view-graph]').evaluate((el) => el.classList.contains('active'));
  107 |     expect(gHasActive).toBe(true);
  108 |     // G → F.
  109 |     await page.keyboard.press('f');
  110 |     await page.waitForSelector('[data-testid=flow-view]', { timeout: 3000 });
  111 |     const fHasActive = await page.locator('[data-testid=view-flow]').evaluate((el) => el.classList.contains('active'));
  112 |     expect(fHasActive).toBe(true);
  113 |     // Playhead preserved (frame > 0).
  114 |     const playheadX = await page.locator('[data-testid=strip-playhead]').first().getAttribute('x1');
  115 |     expect(Number(playheadX)).toBeGreaterThan(0);
  116 |   });
  117 | 
  118 |   test('Showcase: Flow hero shots — default / scrubbed / panel', async ({ page }) => {
  119 |     await page.goto('/?mode=replay');
  120 |     await page.waitForSelector('[data-testid=flow-view]');
  121 |     await page.waitForTimeout(800);
  122 |     await page.screenshot({ path: path.join(SHOTS, 'iter2-flow-default.png'), fullPage: false });
  123 |     await focusBody(page);
  124 |     for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
  125 |     await page.waitForTimeout(400);
  126 |     await page.screenshot({ path: path.join(SHOTS, 'iter2-flow-active.png'), fullPage: false });
  127 |     // Scrub a few more to land near a subagent_dispatch in the live mock fixture.
  128 |     for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  129 |     await page.waitForTimeout(400);
  130 |     await page.screenshot({ path: path.join(SHOTS, 'iter2-flow-subagent-stack.png'), fullPage: false });
  131 |   });
  132 | });
  133 | 
```