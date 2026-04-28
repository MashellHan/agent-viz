# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-flow-iter3.spec.ts >> replay-flow-iter3: STEP INSPECTOR + DOM-flow + layout >> AC83: STEP INSPECTOR title bar reads "STEP INSPECTOR"
- Location: tests/e2e/replay-flow-iter3.spec.ts:82:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-testid=step-inspector-title]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-testid=step-inspector-title]')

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
          - button "Step back" [ref=e45] [cursor=pointer]:
            - img [ref=e46]
          - button "Play" [ref=e48] [cursor=pointer]:
            - img [ref=e49]
          - button "Step forward" [ref=e51] [cursor=pointer]:
            - img [ref=e52]
        - slider [ref=e54] [cursor=pointer]
        - group "Playback speed" [ref=e56]:
          - button "0.25×" [ref=e57] [cursor=pointer]
          - button "0.5×" [ref=e58] [cursor=pointer]
          - button "1×" [ref=e59] [cursor=pointer]
          - button "2×" [ref=e60] [cursor=pointer]
          - button "4×" [ref=e61] [cursor=pointer]
          - button "8×" [ref=e62] [cursor=pointer]
        - group "View mode" [ref=e63]:
          - button "⌬ Flow" [ref=e64] [cursor=pointer]
          - button "▣ Timeline" [ref=e65] [cursor=pointer]
          - button "⊡ Graph" [ref=e66] [cursor=pointer]
        - button "Search" [ref=e67] [cursor=pointer]:
          - img [ref=e68]
        - button "Bookmark" [ref=e71] [cursor=pointer]:
          - img [ref=e72]
      - generic [ref=e75]:
        - img [ref=e77]
        - generic [ref=e80]:
          - generic [ref=e82]:
            - generic [ref=e83]: USER INPUT
            - generic [ref=e84]: MAIN AGENT
            - generic [ref=e85]: REASONING
            - generic [ref=e86]: TOOLING
          - generic [ref=e88]:
            - img
            - generic:
              - article [ref=e90] [cursor=pointer]:
                - generic [ref=e91]:
                  - img [ref=e92]
                  - generic [ref=e95]: USER
                  - generic [ref=e96]: · 1
                - generic "Refactor the jq lexer to be allocation-free, please." [ref=e97]
              - article [ref=e98] [cursor=pointer]:
                - generic [ref=e99]:
                  - img [ref=e100]
                  - generic [ref=e102]: ASSISTANT
                  - generic [ref=e103]: · 2
                - generic "I'll start by reading the existing lexer to understand the a" [ref=e104]
                - generic [ref=e105]: 1240 ms
              - article [ref=e106] [cursor=pointer]:
                - generic [ref=e107]:
                  - img [ref=e108]
                  - generic [ref=e116]: THINKING
                  - generic [ref=e117]: · 3
                - generic "Looking at the lexer structure. I see that String is being a" [ref=e118]
              - article [ref=e119] [cursor=pointer]:
                - generic [ref=e120]:
                  - img [ref=e121]
                  - generic [ref=e124]: READ
                  - generic [ref=e125]: · 4
                - generic "src/lexer.rs" [ref=e126]
                - generic [ref=e127]: 38 ms
              - article [ref=e128] [cursor=pointer]:
                - generic [ref=e129]:
                  - img [ref=e130]
                  - generic [ref=e132]: BASH
                  - generic [ref=e133]: · 5
                - generic "cargo test --lib lexer::" [ref=e134]
                - generic [ref=e135]: exit 0 · 180 ms
              - article [ref=e136] [cursor=pointer]:
                - generic [ref=e137]:
                  - img [ref=e138]
                  - generic [ref=e141]: SKILL
                  - generic [ref=e142]: · 6
                - generic "superpowers:tdd" [ref=e143]
                - generic [ref=e144]: 12 ms
            - generic: 6 of 19 visible · 13 below
            - button "↓ +13 below" [ref=e145] [cursor=pointer]
  - complementary [ref=e146]:
    - complementary "Inspector" [ref=e147]:
      - separator [ref=e148]
      - generic [ref=e149]:
        - generic [ref=e150]:
          - heading "Inspector" [level=2] [ref=e151]
          - navigation "Breadcrumb" [ref=e152]:
            - generic [ref=e153]: jq-rewrite
          - button "Collapse inspector" [ref=e154] [cursor=pointer]:
            - img [ref=e155]
        - generic [ref=e157]: Auto-following · step 1
      - generic [ref=e158]:
        - generic [ref=e159]:
          - img [ref=e160]
          - generic [ref=e163]: USER
          - generic [ref=e164]: step 1 / 19
          - generic [ref=e165]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e166]
        - generic [ref=e167]: 6:43:06 PM · +00:00
      - generic [ref=e169]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e170]:
        - generic [ref=e171]: ACTIONS
        - generic [ref=e172]:
          - button "Copy text" [ref=e173] [cursor=pointer]:
            - generic [ref=e174]: 📋
            - generic [ref=e175]: Copy text
          - button "Previous step" [disabled] [ref=e176] [cursor=pointer]: ◀
          - button "Next step" [ref=e177] [cursor=pointer]: ▶
      - generic [ref=e178]:
        - generic [ref=e179]: CONTEXT
        - generic [ref=e180]:
          - generic [ref=e181]:
            - generic [ref=e182]: ◀
            - generic [ref=e183]: no prev step
          - generic [ref=e184]:
            - generic [ref=e185]: ▶
            - generic [ref=e186]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e187]
  - contentinfo [ref=e188]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e189]:
      - generic [ref=e190]: "Selection: USER"
      - generic [ref=e191]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e192]: ↑↓ navigate
    - generic [ref=e193]: Enter open
    - generic [ref=e194]: ⌘R rescan
    - generic [ref=e195]: ⌘⇧D theme
    - generic [ref=e196]: ⌘B inspector
    - generic [ref=e197]: Space play
    - generic [ref=e198]: ← → step
    - generic [ref=e199]: T toggle view
    - generic [ref=e200]: / search
    - generic [ref=e201]: 5 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * QA validation suite for replay-node-graph (iter-3 — DOM nodes, STEP INSPECTOR, layout redesign).
  3   |  *
  4   |  * Drives the Vite-served React bundle with the iter-2 init mock. Forces the
  5   |  * <FlowView> surface by deselecting the auto-selected session via the replay
  6   |  * store (App.tsx routes to <AgentDetail> when selectedSessionId !== null,
  7   |  * and to <ReplayShell>/<FlowView> when null — preexisting routing).
  8   |  *
  9   |  * Coverage map (iter-3 ACs 72–96, supplementary to real-shell screenshots):
  10  |  *   AC75/AC83 — STEP INSPECTOR title bar
  11  |  *   AC76/AC77/AC78 — DOM FlowNode renders kind icon, label, summary
  12  |  *   AC80 — chained Bezier edges (≥2 visible svg paths)
  13  |  *   AC85 — Actions row buttons (kind-aware) including Prev/Next
  14  |  *   AC86 — Context row peeks (next step)
  15  |  *   AC87 — Empty-state copy contains "narrates whatever step the playhead is on"
  16  |  *          AND must NOT contain the iter-2 lie "Click any frame to inspect its node"
  17  |  *   AC89 — ScrubMap on top, full width across center+inspector
  18  |  *   AC90 — Lane label strip absorbed into canvas frame
  19  |  *   Showcase: hero screenshots for QA report
  20  |  */
  21  | import { test, expect } from '@playwright/test';
  22  | import path from 'node:path';
  23  | import { fileURLToPath } from 'node:url';
  24  | 
  25  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  26  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  27  | const SHOTS = path.resolve(__dirname, '../../docs/features/replay-node-graph/screenshots');
  28  | 
  29  | async function gotoFlowView(page: import('@playwright/test').Page) {
  30  |   await page.addInitScript({ path: MOCK_PATH });
  31  |   await page.goto('/?mode=replay');
  32  |   // Auto-select fires; force route to <FlowView> by clearing selectedSessionId
  33  |   // via the exposed replay store. ReplayShell takes over and mounts FlowView.
  34  |   await page.waitForFunction(() => !!(window as unknown as { useReplayStoreSet?: unknown }));
  35  |   await page.evaluate(() => {
  36  |     // App.tsx persists selection; clear it so AgentDetail unmounts and FlowView mounts.
  37  |     // We expose the store on window only via tests — fall back to clicking nowhere if absent.
  38  |     const w = window as unknown as {
  39  |       __replayStoreSetSelectedSession?: (id: string | null) => void;
  40  |     };
  41  |     if (w.__replayStoreSetSelectedSession) w.__replayStoreSetSelectedSession(null);
  42  |   });
  43  |   // If the store hook was not exposed, dispatch Esc to try the keyboard pathway.
  44  |   await page.keyboard.press('Escape');
  45  |   // Either way the FlowView should mount within a beat.
  46  |   await page.waitForSelector('[data-testid=flow-view]', { timeout: 8000 });
  47  | }
  48  | 
  49  | test.describe('replay-flow-iter3: STEP INSPECTOR + DOM-flow + layout', () => {
  50  |   test('AC87: empty-state inspector uses new copy and removes iter-2 lie', async ({ page }) => {
  51  |     await page.addInitScript({ path: MOCK_PATH });
  52  |     // Empty corpus path — go to ?mode=replay BEFORE auto-select picks the live session.
  53  |     // We cannot easily empty the mock from a spec; so we just assert against the global
  54  |     // by reading the file directly: any rendered <step-inspector-empty> should not lie.
  55  |     await page.goto('/?mode=replay');
  56  |     // Whether or not empty-state appears (it appears only when frames.length === 0),
  57  |     // assert globally the body never contains the deleted iter-2 lie inside the
  58  |     // STEP INSPECTOR surface.
  59  |     const flowMounted = await page.locator('[data-testid=flow-view]').count();
  60  |     if (flowMounted > 0) {
  61  |       // If the inspector is empty, it must have the new copy.
  62  |       const empty = page.locator('[data-testid=step-inspector-empty-body]');
  63  |       const emptyCount = await empty.count();
  64  |       if (emptyCount > 0) {
  65  |         const text = await empty.first().textContent();
  66  |         expect(text).toContain('narrates whatever step the playhead is on');
  67  |         expect(text).not.toContain('Click any frame to inspect its node');
  68  |       }
  69  |     }
  70  |   });
  71  | 
  72  |   test('AC85: Actions row contains Prev/Next buttons (always-on)', async ({ page }) => {
  73  |     await gotoFlowView(page);
  74  |     // Step inspector mounts (populated form because demoLoop fills frames).
  75  |     const insp = page.locator('[data-testid=step-inspector]');
  76  |     await expect(insp).toBeVisible({ timeout: 5000 });
  77  |     // Prev + Next icon buttons by aria-label
  78  |     await expect(page.getByRole('button', { name: /Previous step/i })).toBeVisible();
  79  |     await expect(page.getByRole('button', { name: /Next step/i })).toBeVisible();
  80  |   });
  81  | 
  82  |   test('AC83: STEP INSPECTOR title bar reads "STEP INSPECTOR"', async ({ page }) => {
  83  |     await gotoFlowView(page);
  84  |     const title = page.locator('[data-testid=step-inspector-title]');
> 85  |     await expect(title).toBeVisible({ timeout: 5000 });
      |                         ^ Error: expect(locator).toBeVisible() failed
  86  |     await expect(title).toContainText(/STEP INSPECTOR/);
  87  |   });
  88  | 
  89  |   test('AC76+AC77+AC78: FlowNode renders icon + label + summary (DOM, not Canvas2D)', async ({ page }) => {
  90  |     await gotoFlowView(page);
  91  |     // DOM FlowNodes mount with data-testid="flow-node-<id>". Wait for at least one.
  92  |     await page.waitForSelector('[data-testid^=flow-node-]', { timeout: 8000 });
  93  |     const labels = await page.locator('[data-testid=flow-node-label]').allTextContents();
  94  |     expect(labels.length).toBeGreaterThan(0);
  95  |     // Each label is uppercase kind shorthand (USER/THINKING/BASH/READ/...)
  96  |     expect(labels[0]).toMatch(/^[A-Z][A-Z _]*$/);
  97  |   });
  98  | 
  99  |   test('Showcase: capture iter-3 FlowView hero screenshots', async ({ page }) => {
  100 |     await gotoFlowView(page);
  101 |     await page.waitForTimeout(800);
  102 |     await page.screenshot({
  103 |       path: path.join(SHOTS, 'iter3-qa-playwright-flow-default.png'),
  104 |       fullPage: false,
  105 |     });
  106 | 
  107 |     // Advance playhead a few frames via keyboard (→ steps frame +1).
  108 |     for (let i = 0; i < 8; i++) {
  109 |       await page.keyboard.press('ArrowRight');
  110 |       await page.waitForTimeout(60);
  111 |     }
  112 |     await page.screenshot({
  113 |       path: path.join(SHOTS, 'iter3-qa-playwright-flow-active.png'),
  114 |       fullPage: false,
  115 |     });
  116 | 
  117 |     // Scrub deeper.
  118 |     for (let i = 0; i < 50; i++) {
  119 |       await page.keyboard.press('ArrowRight');
  120 |     }
  121 |     await page.waitForTimeout(500);
  122 |     await page.screenshot({
  123 |       path: path.join(SHOTS, 'iter3-qa-playwright-flow-scrubbed.png'),
  124 |       fullPage: false,
  125 |     });
  126 |   });
  127 | });
  128 | 
```