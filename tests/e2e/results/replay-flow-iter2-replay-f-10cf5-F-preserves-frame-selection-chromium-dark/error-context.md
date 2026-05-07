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
    - generic [ref=e6]: Sessions 5
    - tablist "Session lifecycle filter" [ref=e7]:
      - tab "Live" [selected] [ref=e8] [cursor=pointer]:
        - generic [ref=e9]: Live
        - generic [ref=e10]: 2 + 2
      - tab "Ended" [ref=e11] [cursor=pointer]:
        - generic [ref=e12]: Ended
        - generic [ref=e13]: "1"
    - listbox "Sessions" [ref=e15]:
      - option "session live jq-rewrite cc Refactor the jq lexer to be allocation-free, please. /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 33s ago" [selected] [ref=e17] [cursor=pointer]:
        - generic [ref=e18]:
          - generic "session live" [ref=e19]:
            - generic [ref=e21]: LIVE
          - generic "/Users/dev/code/jq-rewrite" [ref=e22]: jq-rewrite
          - 'generic "source: claude-code" [ref=e23]': cc
        - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e24]: Refactor the jq lexer to be allocation-free, please.
        - generic [ref=e25]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 33s ago
      - option "session live brand-new cc (no preview) /Users/dev/work/brand-new · 0 spans · 31s ago" [ref=e27] [cursor=pointer]:
        - generic [ref=e28]:
          - generic "session live" [ref=e29]:
            - generic [ref=e31]: LIVE
          - generic "/Users/dev/work/brand-new" [ref=e32]: brand-new
          - 'generic "source: claude-code" [ref=e33]': cc
        - generic "No first-user-message preview yet" [ref=e34]: (no preview)
        - generic [ref=e35]: /Users/dev/work/brand-new · 0 spans · 31s ago
      - generic [ref=e36]:
        - generic: IDLE
        - option "session idle pdf-tools cc Build a tiny PDF page-counter CLI. /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago" [ref=e37] [cursor=pointer]:
          - generic [ref=e38]:
            - generic "session idle" [ref=e39]:
              - generic [ref=e41]: IDLE
            - generic "/Users/dev/scratch/pdf-tools" [ref=e42]: pdf-tools
            - 'generic "source: claude-code" [ref=e43]': cc
          - generic "Build a tiny PDF page-counter CLI. — From first user message" [ref=e44]: Build a tiny PDF page-counter CLI.
          - generic [ref=e45]: /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago
      - option "session idle legacy-app cc ⚠ Look at this file. /Users/dev/work/legacy-app · 3 spans · 25m ago" [ref=e47] [cursor=pointer]:
        - generic [ref=e48]:
          - generic "session idle" [ref=e49]:
            - generic [ref=e51]: IDLE
          - generic "/Users/dev/work/legacy-app" [ref=e52]: legacy-app
          - 'generic "source: claude-code" [ref=e53]': cc
          - generic "4 unparsed entries — see right pane." [ref=e54]: ⚠
        - generic "Look at this file. — From first user message" [ref=e55]: Look at this file.
        - generic [ref=e56]: /Users/dev/work/legacy-app · 3 spans · 25m ago
  - main [ref=e57]:
    - generic [ref=e58]:
      - button "Flow" [ref=e59] [cursor=pointer]
      - button "Replay" [ref=e60] [cursor=pointer]
      - button "Overview" [ref=e61] [cursor=pointer]
    - generic [ref=e62]:
      - generic [ref=e63]:
        - generic [ref=e64]:
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e65]: Refactor the jq lexer to be allocation-free, please.
          - generic "session active" [ref=e66]:
            - generic [ref=e67]: ACTIVE
        - generic [ref=e68]:
          - generic [ref=e69]: /Users/dev/code/jq-rewrite
          - text: · feat/jq-v2
      - button "MAIN AGENT" [ref=e70] [cursor=pointer]:
        - generic [ref=e71]:
          - generic [ref=e72]: MAIN AGENT
          - generic "main agent active" [ref=e73]:
            - generic [ref=e74]: ACTIVE
        - generic [ref=e77]:
          - generic [ref=e78]:
            - generic [ref=e79]: "19"
            - generic [ref=e80]: spans
          - generic [ref=e81]: ·
          - generic [ref=e82]:
            - generic [ref=e83]: "2"
            - generic [ref=e84]: files
          - generic [ref=e85]: ·
          - generic [ref=e86]:
            - generic [ref=e87]: "0"
            - generic [ref=e88]: tok
          - generic [ref=e89]: ·
          - generic [ref=e90]:
            - generic [ref=e91]: started
            - generic [ref=e92]: 5m ago
        - 'status "Now: HOOK, PreToolUse, 45s ago" [ref=e93]':
          - generic [ref=e94]:
            - img [ref=e95]
            - generic [ref=e99]: HOOK
            - generic [ref=e100]: 45s ago
          - paragraph [ref=e101]: PreToolUse
      - region "SUB-AGENTS" [ref=e102]:
        - generic [ref=e104]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e105]:
          - generic [ref=e106]:
            - tablist "Sub-agent status filter" [ref=e107]:
              - tab "Active 0 sub-agents" [selected] [ref=e108]:
                - generic [ref=e109]: Active
                - generic [ref=e110]: "0"
                - generic [ref=e111]: 0 sub-agents
              - tab "All 1 sub-agent" [ref=e112] [cursor=pointer]:
                - generic [ref=e113]: All
                - generic [ref=e114]: "1"
                - generic [ref=e115]: 1 sub-agent
              - tab "Done 1 sub-agent" [ref=e116] [cursor=pointer]:
                - generic [ref=e117]: Done
                - generic [ref=e118]: "1"
                - generic [ref=e119]: 1 sub-agent
              - tab "Failed 0 sub-agents" [disabled] [ref=e120]:
                - generic [ref=e121]: Failed
                - generic [ref=e122]: "0"
                - generic [ref=e123]: 0 sub-agents
            - generic [ref=e124]: 1 total
        - region "Agent roster" [ref=e125]:
          - status "pm, idle" [ref=e126]:
            - generic [ref=e129]: PM
            - generic [ref=e131]: —
            - generic [ref=e132]: —
          - status "designer, idle" [ref=e133]:
            - generic [ref=e136]: DESIGNER
            - generic [ref=e138]: —
            - generic [ref=e139]: —
          - status "dev, idle, RETURN ok" [ref=e140]:
            - generic [ref=e143]: DEV
            - generic [ref=e145]: —
            - generic [ref=e146]: idle 49s ago
          - status "qa, idle" [ref=e147]:
            - generic [ref=e150]: QA
            - generic [ref=e152]: —
            - generic [ref=e153]: —
          - status "reviewer, idle" [ref=e154]:
            - generic [ref=e157]: REVIEWER
            - generic [ref=e159]: —
            - generic [ref=e160]: —
        - generic [ref=e161]: No sub-agents are active right now. Switch to All or Done to review history.
      - region "Files touched" [ref=e162]:
        - generic [ref=e163]:
          - generic [ref=e164]: FILES TOUCHED
          - generic [ref=e165]: (2)
        - list [ref=e166]:
          - listitem [ref=e167]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e168]
            - generic [ref=e170]: write
            - generic [ref=e171]: 48s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e172] [cursor=pointer]: ↗
          - listitem [ref=e173]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e174]
            - generic [ref=e176]: edit
            - generic [ref=e177]: 49s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e178] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e179]:
        - generic [ref=e181]: main
        - generic [ref=e201]: "111111"
  - complementary [ref=e204]:
    - complementary "Inspector" [ref=e205]:
      - separator "Resize inspector" [ref=e206]
      - generic [ref=e208]:
        - generic [ref=e209]:
          - heading "Inspector" [level=2] [ref=e210]
          - navigation "Breadcrumb" [ref=e211]:
            - generic [ref=e212]: jq-rewrite
          - button "Collapse inspector" [ref=e213] [cursor=pointer]:
            - img [ref=e214]
        - generic [ref=e216]: Auto-following · step 1
      - generic [ref=e217]:
        - generic [ref=e218]:
          - img [ref=e219]
          - generic [ref=e222]: USER
          - generic [ref=e223]: step 1 / 19
          - generic [ref=e224]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e225]
        - generic [ref=e226]: 6:14:19 PM · +00:00
      - generic [ref=e228]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e229]:
        - generic [ref=e230]: ACTIONS
        - generic [ref=e231]:
          - button "Copy text" [ref=e232] [cursor=pointer]:
            - generic [ref=e233]: 📋
            - generic [ref=e234]: Copy text
          - button "Previous step" [disabled] [ref=e235] [cursor=pointer]: ◀
          - button "Next step" [ref=e236] [cursor=pointer]: ▶
      - generic [ref=e237]:
        - generic [ref=e238]: CONTEXT
        - generic [ref=e239]:
          - generic [ref=e240]:
            - generic [ref=e241]: ◀
            - generic [ref=e242]: no prev step
          - generic [ref=e243]:
            - generic [ref=e244]: ▶
            - generic [ref=e245]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e246]
  - contentinfo [ref=e247]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e248]:
      - generic [ref=e249]: "Selection: USER"
      - generic [ref=e250]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e251]: ↑↓ navigate
    - generic [ref=e252]: Enter open
    - generic [ref=e253]: ⌘R rescan
    - generic [ref=e254]: ⌘⇧D theme
    - generic [ref=e255]: ⌘B inspector
    - generic [ref=e256]: Space play
    - generic [ref=e257]: ← → step
    - generic [ref=e258]: T toggle view
    - generic [ref=e259]: / search
    - generic [ref=e260]: 5 sessions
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