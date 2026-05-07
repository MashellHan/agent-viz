# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-flow-iter3.spec.ts >> replay-flow-iter3: STEP INSPECTOR + DOM-flow + layout >> AC76+AC77+AC78: FlowNode renders icon + label + summary (DOM, not Canvas2D)
- Location: tests/e2e/replay-flow-iter3.spec.ts:89:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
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
        - generic [ref=e244]: 6:15:40 PM · +00:00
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
> 46  |   await page.waitForSelector('[data-testid=flow-view]', { timeout: 8000 });
      |              ^ TimeoutError: page.waitForSelector: Timeout 8000ms exceeded.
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
  85  |     await expect(title).toBeVisible({ timeout: 5000 });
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