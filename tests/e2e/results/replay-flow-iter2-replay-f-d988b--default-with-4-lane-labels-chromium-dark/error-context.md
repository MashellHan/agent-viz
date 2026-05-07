# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-flow-iter2.spec.ts >> replay-flow-iter2: AC verification >> AC42+AC46: cold launch shows Flow view by default with 4 lane labels
- Location: tests/e2e/replay-flow-iter2.spec.ts:37:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
Call log:
  - waiting for locator('[data-testid=replay-shell]') to be visible

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 5 · 2 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Live" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Live
        - generic [ref=e11]: 2 + 2
      - tab "Ended" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Ended
        - generic [ref=e14]: "1"
    - listbox "Sessions" [ref=e16]:
      - option "session live jq-rewrite cc Refactor the jq lexer to be allocation-free, please. /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 8s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/code/jq-rewrite" [ref=e23]: jq-rewrite
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e25]: Refactor the jq lexer to be allocation-free, please.
        - generic [ref=e26]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 8s ago
      - option "session live brand-new cc (no preview) /Users/dev/work/brand-new · 0 spans · 6s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/dev/work/brand-new" [ref=e33]: brand-new
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "No first-user-message preview yet" [ref=e35]: (no preview)
        - generic [ref=e36]: /Users/dev/work/brand-new · 0 spans · 6s ago
      - generic [ref=e37]:
        - generic: IDLE
        - option "session idle pdf-tools cc Build a tiny PDF page-counter CLI. /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago" [ref=e38] [cursor=pointer]:
          - generic [ref=e39]:
            - generic "session idle" [ref=e40]:
              - generic [ref=e42]: IDLE
            - generic "/Users/dev/scratch/pdf-tools" [ref=e43]: pdf-tools
            - 'generic "source: claude-code" [ref=e44]': cc
          - generic "Build a tiny PDF page-counter CLI. — From first user message" [ref=e45]: Build a tiny PDF page-counter CLI.
          - generic [ref=e46]: /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago
      - option "session idle legacy-app cc ⚠ Look at this file. /Users/dev/work/legacy-app · 3 spans · 25m ago" [ref=e48] [cursor=pointer]:
        - generic [ref=e49]:
          - generic "session idle" [ref=e50]:
            - generic [ref=e52]: IDLE
          - generic "/Users/dev/work/legacy-app" [ref=e53]: legacy-app
          - 'generic "source: claude-code" [ref=e54]': cc
          - generic "4 unparsed entries — see right pane." [ref=e55]: ⚠
        - generic "Look at this file. — From first user message" [ref=e56]: Look at this file.
        - generic [ref=e57]: /Users/dev/work/legacy-app · 3 spans · 25m ago
  - main [ref=e58]:
    - generic [ref=e59]:
      - button "Flow" [ref=e60] [cursor=pointer]
      - button "Replay" [ref=e61] [cursor=pointer]
      - button "Overview" [ref=e62] [cursor=pointer]
    - generic [ref=e63]:
      - generic [ref=e64]:
        - generic [ref=e65]:
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e66]: Refactor the jq lexer to be allocation-free, please.
          - generic "session active" [ref=e67]:
            - generic [ref=e68]: ACTIVE
        - generic [ref=e69]:
          - generic [ref=e70]: /Users/dev/code/jq-rewrite
          - text: · feat/jq-v2
      - button "MAIN AGENT" [ref=e71] [cursor=pointer]:
        - generic [ref=e72]:
          - generic [ref=e73]: MAIN AGENT
          - generic "main agent active" [ref=e74]:
            - generic [ref=e75]: ACTIVE
        - generic [ref=e78]:
          - generic [ref=e79]:
            - generic [ref=e80]: "19"
            - generic [ref=e81]: spans
          - generic [ref=e82]: ·
          - generic [ref=e83]:
            - generic [ref=e84]: "2"
            - generic [ref=e85]: files
          - generic [ref=e86]: ·
          - generic [ref=e87]:
            - generic [ref=e88]: "0"
            - generic [ref=e89]: tok
          - generic [ref=e90]: ·
          - generic [ref=e91]:
            - generic [ref=e92]: started
            - generic [ref=e93]: 5m ago
        - 'status "Now: HOOK, PreToolUse, 20s ago" [ref=e94]':
          - generic [ref=e95]:
            - img [ref=e96]
            - generic [ref=e100]: HOOK
            - generic [ref=e101]: 20s ago
          - paragraph [ref=e102]: PreToolUse
      - region "SUB-AGENTS" [ref=e103]:
        - generic [ref=e105]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e106]:
          - generic [ref=e107]:
            - tablist "Sub-agent status filter" [ref=e108]:
              - tab "Active 0 sub-agents" [selected] [ref=e109]:
                - generic [ref=e110]: Active
                - generic [ref=e111]: "0"
                - generic [ref=e112]: 0 sub-agents
              - tab "All 1 sub-agent" [ref=e113] [cursor=pointer]:
                - generic [ref=e114]: All
                - generic [ref=e115]: "1"
                - generic [ref=e116]: 1 sub-agent
              - tab "Done 1 sub-agent" [ref=e117] [cursor=pointer]:
                - generic [ref=e118]: Done
                - generic [ref=e119]: "1"
                - generic [ref=e120]: 1 sub-agent
              - tab "Failed 0 sub-agents" [disabled] [ref=e121]:
                - generic [ref=e122]: Failed
                - generic [ref=e123]: "0"
                - generic [ref=e124]: 0 sub-agents
            - generic [ref=e125]: 1 total
        - region "Agent roster" [ref=e126]:
          - status "pm, idle" [ref=e127]:
            - generic [ref=e130]: PM
            - generic [ref=e132]: —
            - generic [ref=e133]: —
          - status "designer, idle" [ref=e134]:
            - generic [ref=e137]: DESIGNER
            - generic [ref=e139]: —
            - generic [ref=e140]: —
          - status "dev, recently-finished, RETURN ok" [ref=e141]:
            - generic [ref=e144]: DEV
            - generic [ref=e145]:
              - img [ref=e146]
              - generic [ref=e150]: RETURN
              - generic [ref=e151]: → ok
            - generic [ref=e152]: finished 24s ago
          - status "qa, idle" [ref=e153]:
            - generic [ref=e156]: QA
            - generic [ref=e158]: —
            - generic [ref=e159]: —
          - status "reviewer, idle" [ref=e160]:
            - generic [ref=e163]: REVIEWER
            - generic [ref=e165]: —
            - generic [ref=e166]: —
        - generic [ref=e167]: No sub-agents are active right now. Switch to All or Done to review history.
      - region "Files touched" [ref=e168]:
        - generic [ref=e169]:
          - generic [ref=e170]: FILES TOUCHED
          - generic [ref=e171]: (2)
        - list [ref=e172]:
          - listitem [ref=e173]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e174]
            - generic [ref=e176]: write
            - generic [ref=e177]: 23s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e178] [cursor=pointer]: ↗
          - listitem [ref=e179]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e180]
            - generic [ref=e182]: edit
            - generic [ref=e183]: 24s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e184] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e185]:
        - generic [ref=e187]: main
        - generic [ref=e208]: "111111"
  - complementary [ref=e211]:
    - complementary "Inspector" [ref=e212]:
      - separator "Resize inspector" [ref=e213]
      - generic [ref=e215]:
        - generic [ref=e216]:
          - heading "Inspector" [level=2] [ref=e217]
          - navigation "Breadcrumb" [ref=e218]:
            - generic [ref=e219]: jq-rewrite
          - button "Collapse inspector" [ref=e220] [cursor=pointer]:
            - img [ref=e221]
        - generic [ref=e223]: Auto-following · step 1
      - generic [ref=e224]:
        - generic [ref=e225]:
          - img [ref=e226]
          - generic [ref=e229]: USER
          - generic [ref=e230]: step 1 / 19
          - generic [ref=e231]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e232]
        - generic [ref=e233]: 6:13:05 PM · +00:00
      - generic [ref=e235]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e236]:
        - generic [ref=e237]: ACTIONS
        - generic [ref=e238]:
          - button "Copy text" [ref=e239] [cursor=pointer]:
            - generic [ref=e240]: 📋
            - generic [ref=e241]: Copy text
          - button "Previous step" [disabled] [ref=e242] [cursor=pointer]: ◀
          - button "Next step" [ref=e243] [cursor=pointer]: ▶
      - generic [ref=e244]:
        - generic [ref=e245]: CONTEXT
        - generic [ref=e246]:
          - generic [ref=e247]:
            - generic [ref=e248]: ◀
            - generic [ref=e249]: no prev step
          - generic [ref=e250]:
            - generic [ref=e251]: ▶
            - generic [ref=e252]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e253]
  - contentinfo [ref=e254]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e255]:
      - generic [ref=e256]: "Selection: USER"
      - generic [ref=e257]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e258]: ↑↓ navigate
    - generic [ref=e259]: Enter open
    - generic [ref=e260]: ⌘R rescan
    - generic [ref=e261]: ⌘⇧D theme
    - generic [ref=e262]: ⌘B inspector
    - generic [ref=e263]: Space play
    - generic [ref=e264]: ← → step
    - generic [ref=e265]: T toggle view
    - generic [ref=e266]: / search
    - generic [ref=e267]: 5 sessions, 2 live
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
> 39  |     await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
      |                ^ TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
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
  92  |     await page.waitForSelector('[data-testid=flow-view]');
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