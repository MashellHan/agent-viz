# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: flow-layout-redesign.spec.ts >> flow-layout-redesign — Flow canvas visual fixes (AC19–AC30) >> AC23/AC24: ordinal ruler or overflow chips render (informational)
- Location: tests/e2e/flow-layout-redesign.spec.ts:184:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
Call log:
  - waiting for locator('[data-testid="flow-view"]') to be visible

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
              - tab "Active 0 sub-agents" [ref=e109] [cursor=pointer]:
                - generic [ref=e110]: Active
                - generic [ref=e111]: "0"
                - generic [ref=e112]: 0 sub-agents
              - tab "All 1 sub-agent" [selected] [ref=e113]:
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
        - tabpanel [ref=e167]:
          - article "sub-agent Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e168] [cursor=pointer]:
            - generic [ref=e169]:
              - generic [ref=e170]: SUB AGENT
              - generic [ref=e172]: DONE
              - generic [ref=e173]: dev
              - generic [ref=e174]: 24s ago
            - generic "Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e175]
            - generic [ref=e176]: Implement zero-copy lexer for jq using &str slices and document the lifetime story.
            - button "Open in Replay →" [ref=e178]
      - region "Files touched" [ref=e179]:
        - generic [ref=e180]:
          - generic [ref=e181]: FILES TOUCHED
          - generic [ref=e182]: (2)
        - list [ref=e183]:
          - listitem [ref=e184]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e185]
            - generic [ref=e187]: write
            - generic [ref=e188]: 23s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e189] [cursor=pointer]: ↗
          - listitem [ref=e190]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e191]
            - generic [ref=e193]: edit
            - generic [ref=e194]: 24s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e195] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e196]:
        - generic [ref=e198]: main
        - generic [ref=e219]: "111111"
  - complementary [ref=e222]:
    - complementary "Inspector" [ref=e223]:
      - separator "Resize inspector" [ref=e224]
      - generic [ref=e226]:
        - generic [ref=e227]:
          - heading "Inspector" [level=2] [ref=e228]
          - navigation "Breadcrumb" [ref=e229]:
            - generic [ref=e230]: jq-rewrite
          - button "Collapse inspector" [ref=e231] [cursor=pointer]:
            - img [ref=e232]
        - generic [ref=e234]: Auto-following · step 1
      - generic [ref=e235]:
        - generic [ref=e236]:
          - img [ref=e237]
          - generic [ref=e240]: USER
          - generic [ref=e241]: step 1 / 19
          - generic [ref=e242]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e243]
        - generic [ref=e244]: 6:05:37 PM · +00:00
      - generic [ref=e246]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e247]:
        - generic [ref=e248]: ACTIONS
        - generic [ref=e249]:
          - button "Copy text" [ref=e250] [cursor=pointer]:
            - generic [ref=e251]: 📋
            - generic [ref=e252]: Copy text
          - button "Previous step" [disabled] [ref=e253] [cursor=pointer]: ◀
          - button "Next step" [ref=e254] [cursor=pointer]: ▶
      - generic [ref=e255]:
        - generic [ref=e256]: CONTEXT
        - generic [ref=e257]:
          - generic [ref=e258]:
            - generic [ref=e259]: ◀
            - generic [ref=e260]: no prev step
          - generic [ref=e261]:
            - generic [ref=e262]: ▶
            - generic [ref=e263]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e264]
  - contentinfo [ref=e265]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e266]:
      - generic [ref=e267]: "Selection: USER"
      - generic [ref=e268]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e269]: ↑↓ navigate
    - generic [ref=e270]: Enter open
    - generic [ref=e271]: ⌘R rescan
    - generic [ref=e272]: ⌘⇧D theme
    - generic [ref=e273]: ⌘B inspector
    - generic [ref=e274]: Space play
    - generic [ref=e275]: ← → step
    - generic [ref=e276]: T toggle view
    - generic [ref=e277]: / search
    - generic [ref=e278]: 5 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * flow-layout-redesign QA (iter-1).
  3   |  *
  4   |  * Verifies the 33 acceptance criteria from
  5   |  * docs/features/flow-layout-redesign/00-spec.md against the Vite dev build with
  6   |  * mocked Tauri IPC. Real-Tauri-shell screenshots are captured separately and
  7   |  * filed under docs/features/flow-layout-redesign/screenshots/ — this spec is
  8   |  * the supplementary automated layer.
  9   |  *
  10  |  * Hero shots written to docs/features/flow-layout-redesign/screenshots/.
  11  |  * One end-to-end video lives in docs/features/flow-layout-redesign/videos/
  12  |  * (Playwright records every test under config `video: 'on'`; we copy the most
  13  |  * relevant one in a post-step).
  14  |  *
  15  |  * IMPORTANT BOOT NOTE:
  16  |  *   When `selectedSessionId` is non-null and `centerMode === 'replay'`, App.tsx
  17  |  *   mounts <AgentDetail>, NOT <ReplayShell>/<FlowView>. To exercise the Flow
  18  |  *   canvas (lane bands, sticky labels, ordinal ruler, overflow chips, window-
  19  |  *   count line) we follow the iter-3 escape hatch: press Escape after boot,
  20  |  *   which clears `selectedSessionId` and lets <ReplayShell> mount FlowView.
  21  |  */
  22  | import { expect, test } from '@playwright/test';
  23  | import path from 'node:path';
  24  | import fs from 'node:fs';
  25  | import { fileURLToPath } from 'node:url';
  26  | 
  27  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  28  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  29  | const FEATURE_DIR = path.resolve(__dirname, '../../docs/features/flow-layout-redesign');
  30  | const SHOTS_DIR = path.resolve(FEATURE_DIR, 'screenshots');
  31  | 
  32  | test.beforeEach(async ({ page }) => {
  33  |   await page.addInitScript({ path: MOCK_PATH });
  34  |   fs.mkdirSync(SHOTS_DIR, { recursive: true });
  35  | });
  36  | 
  37  | async function bootApp(page: import('@playwright/test').Page) {
  38  |   await page.goto('/?mode=replay');
  39  |   await page.waitForSelector('[data-testid="inspector"], [data-testid="inspector-rail"]', {
  40  |     timeout: 7000,
  41  |   });
  42  | }
  43  | 
  44  | async function bootFlowView(page: import('@playwright/test').Page) {
  45  |   await bootApp(page);
  46  |   // Clear selectedSessionId via Esc so AgentDetail unmounts and FlowView mounts.
  47  |   await page.keyboard.press('Escape');
> 48  |   await page.waitForSelector('[data-testid="flow-view"]', { timeout: 8000 });
      |              ^ TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
  49  | }
  50  | 
  51  | test.describe('flow-layout-redesign — Layout (AC1–AC10)', () => {
  52  |   test('AC1/AC2: exactly one right column rendered by Inspector; no StepInspector / no ReplayDrawerHost mount', async ({ page }) => {
  53  |     await bootApp(page);
  54  |     const inspectors = await page.getByTestId('inspector').count();
  55  |     const rails = await page.getByTestId('inspector-rail').count();
  56  |     expect(inspectors + rails).toBe(1);
  57  |     expect(await page.locator('[data-testid="step-inspector"]').count()).toBe(0);
  58  |     expect(await page.locator('[data-testid="node-detail-drawer"]').count()).toBe(0);
  59  |   });
  60  | 
  61  |   test('AC5/AC6: ModeTabs shows Flow / Overview; ⌘1/⌘2/⌘3 switch tabs (post swimlane-retire)', async ({ page }) => {
  62  |     await bootApp(page);
  63  |     const tabs = page.locator('[data-testid^="mode-tab-"]');
  64  |     expect(await tabs.allTextContents()).toEqual(['Flow', 'Overview']);
  65  |     // ⌘2 is now a silent alias for Overview (swimlane-retire).
  66  |     await page.keyboard.press('Meta+2');
  67  |     await expect(page.getByTestId('mode-tab-overview')).toHaveClass(/active/);
  68  |     await page.keyboard.press('Meta+3');
  69  |     await expect(page.getByTestId('mode-tab-overview')).toHaveClass(/active/);
  70  |     await page.keyboard.press('Meta+1');
  71  |     await expect(page.getByTestId('mode-tab-replay')).toHaveClass(/active/);
  72  |   });
  73  | 
  74  |   test('AC3: Inspector default width 380; resize handle present', async ({ page }) => {
  75  |     await bootApp(page);
  76  |     const inspector = page.getByTestId('inspector');
  77  |     const box = await inspector.boundingBox();
  78  |     expect(box).not.toBeNull();
  79  |     expect(Math.round(box!.width)).toBeGreaterThanOrEqual(378);
  80  |     expect(Math.round(box!.width)).toBeLessThanOrEqual(382);
  81  |     await expect(page.getByTestId('inspector-resize')).toBeVisible();
  82  |   });
  83  | 
  84  |   test('AC4: ⌘B toggles Inspector → rail; persists', async ({ page }) => {
  85  |     await bootApp(page);
  86  |     await expect(page.getByTestId('inspector')).toBeVisible();
  87  |     await page.keyboard.press('Meta+b');
  88  |     await expect(page.getByTestId('inspector-rail')).toBeVisible({ timeout: 2000 });
  89  |     await page.screenshot({
  90  |       path: path.join(SHOTS_DIR, '03-inspector-collapsed-rail.png'),
  91  |       fullPage: false,
  92  |     });
  93  |     await page.keyboard.press('Meta+b');
  94  |     await expect(page.getByTestId('inspector')).toBeVisible();
  95  |   });
  96  | 
  97  |   test('AC8: footer shows Selection: line', async ({ page }) => {
  98  |     await bootApp(page);
  99  |     const footer = page.getByTestId('footer-selection');
  100 |     await expect(footer).toBeVisible();
  101 |     const text = (await footer.textContent()) ?? '';
  102 |     expect(text.startsWith('Selection:')).toBe(true);
  103 |   });
  104 | 
  105 |   test('AC10: cold open with no selection → Inspector visible (empty-state path)', async ({ page }) => {
  106 |     await page.goto('/?mode=overview');
  107 |     await page.evaluate(() => sessionStorage.clear());
  108 |     await page.reload();
  109 |     await page.keyboard.press('Escape');
  110 |     await page.keyboard.press('Escape');
  111 |     const ok = await page
  112 |       .getByTestId('inspector')
  113 |       .or(page.getByTestId('inspector-rail'))
  114 |       .first()
  115 |       .isVisible({ timeout: 3000 })
  116 |       .catch(() => false);
  117 |     expect(ok).toBe(true);
  118 |   });
  119 | });
  120 | 
  121 | test.describe('flow-layout-redesign — Inspector identity (AC11–AC18)', () => {
  122 |   test('AC11: header shows title "Inspector" + subtitle', async ({ page }) => {
  123 |     await bootApp(page);
  124 |     await expect(page.getByTestId('inspector-title')).toHaveText('Inspector');
  125 |     await expect(page.getByTestId('inspector-subtitle')).toBeVisible();
  126 |   });
  127 | 
  128 |   test('AC12: selection persists through ⌘1↔⌘2↔⌘3 (sessionStorage round-trip)', async ({ page }) => {
  129 |     await bootApp(page);
  130 |     await page.waitForTimeout(500);
  131 |     await page.evaluate(() => {
  132 |       sessionStorage.setItem(
  133 |         'agent-viz.selection',
  134 |         JSON.stringify({ kind: 'span', sessionId: 'fake', spanId: 'fake' }),
  135 |       );
  136 |     });
  137 |     await page.keyboard.press('Meta+2');
  138 |     await page.waitForTimeout(150);
  139 |     await page.keyboard.press('Meta+3');
  140 |     await page.waitForTimeout(150);
  141 |     await page.keyboard.press('Meta+1');
  142 |     const stored = await page.evaluate(() => sessionStorage.getItem('agent-viz.selection'));
  143 |     expect(stored).not.toBeNull();
  144 |   });
  145 | 
  146 |   test('AC15/AC16: action chips render and are non-empty (in FlowView path)', async ({ page }) => {
  147 |     await bootFlowView(page);
  148 |     const actions = page.getByTestId('step-actions-row');
```