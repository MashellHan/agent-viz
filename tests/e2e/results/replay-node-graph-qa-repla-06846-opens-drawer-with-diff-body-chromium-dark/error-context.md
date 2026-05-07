# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-node-graph-qa.spec.ts >> replay-node-graph: AC verification >> AC15+AC18: clicking a file_edit row opens drawer with diff body
- Location: tests/e2e/replay-node-graph-qa.spec.ts:64:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForSelector: Test timeout of 30000ms exceeded.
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
      - option "session live jq-rewrite cc Refactor the jq lexer to be allocation-free, please. /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 28s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/code/jq-rewrite" [ref=e23]: jq-rewrite
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e25]: Refactor the jq lexer to be allocation-free, please.
        - generic [ref=e26]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 28s ago
      - option "session live brand-new cc (no preview) /Users/dev/work/brand-new · 0 spans · 26s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/dev/work/brand-new" [ref=e33]: brand-new
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "No first-user-message preview yet" [ref=e35]: (no preview)
        - generic [ref=e36]: /Users/dev/work/brand-new · 0 spans · 26s ago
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
        - 'status "Now: HOOK, PreToolUse, 40s ago" [ref=e94]':
          - generic [ref=e95]:
            - img [ref=e96]
            - generic [ref=e100]: HOOK
            - generic [ref=e101]: 40s ago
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
          - status "dev, idle, RETURN ok" [ref=e141]:
            - generic [ref=e144]: DEV
            - generic [ref=e146]: —
            - generic [ref=e147]: idle 44s ago
          - status "qa, idle" [ref=e148]:
            - generic [ref=e151]: QA
            - generic [ref=e153]: —
            - generic [ref=e154]: —
          - status "reviewer, idle" [ref=e155]:
            - generic [ref=e158]: REVIEWER
            - generic [ref=e160]: —
            - generic [ref=e161]: —
        - generic [ref=e162]: No sub-agents are active right now. Switch to All or Done to review history.
      - region "Files touched" [ref=e163]:
        - generic [ref=e164]:
          - generic [ref=e165]: FILES TOUCHED
          - generic [ref=e166]: (2)
        - list [ref=e167]:
          - listitem [ref=e168]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e169]
            - generic [ref=e171]: write
            - generic [ref=e172]: 43s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e173] [cursor=pointer]: ↗
          - listitem [ref=e174]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e175]
            - generic [ref=e177]: edit
            - generic [ref=e178]: 44s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e179] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e180]:
        - generic [ref=e182]: main
        - generic [ref=e203]: "111111"
  - complementary [ref=e206]:
    - complementary "Inspector" [ref=e207]:
      - separator "Resize inspector" [ref=e208]
      - generic [ref=e210]:
        - generic [ref=e211]:
          - heading "Inspector" [level=2] [ref=e212]
          - navigation "Breadcrumb" [ref=e213]:
            - generic [ref=e214]: jq-rewrite
          - button "Collapse inspector" [ref=e215] [cursor=pointer]:
            - img [ref=e216]
        - generic [ref=e218]: Auto-following · step 1
      - generic [ref=e219]:
        - generic [ref=e220]:
          - img [ref=e221]
          - generic [ref=e224]: USER
          - generic [ref=e225]: step 1 / 19
          - generic [ref=e226]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e227]
        - generic [ref=e228]: 6:17:06 PM · +00:00
      - generic [ref=e230]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e231]:
        - generic [ref=e232]: ACTIONS
        - generic [ref=e233]:
          - button "Copy text" [ref=e234] [cursor=pointer]:
            - generic [ref=e235]: 📋
            - generic [ref=e236]: Copy text
          - button "Previous step" [disabled] [ref=e237] [cursor=pointer]: ◀
          - button "Next step" [ref=e238] [cursor=pointer]: ▶
      - generic [ref=e239]:
        - generic [ref=e240]: CONTEXT
        - generic [ref=e241]:
          - generic [ref=e242]:
            - generic [ref=e243]: ◀
            - generic [ref=e244]: no prev step
          - generic [ref=e245]:
            - generic [ref=e246]: ▶
            - generic [ref=e247]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e248]
  - contentinfo [ref=e249]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e250]:
      - generic [ref=e251]: "Selection: USER"
      - generic [ref=e252]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e253]: ↑↓ navigate
    - generic [ref=e254]: Enter open
    - generic [ref=e255]: ⌘R rescan
    - generic [ref=e256]: ⌘⇧D theme
    - generic [ref=e257]: ⌘B inspector
    - generic [ref=e258]: Space play
    - generic [ref=e259]: ← → step
    - generic [ref=e260]: T toggle view
    - generic [ref=e261]: / search
    - generic [ref=e262]: 5 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * QA validation suite for replay-node-graph (iter1).
  3   |  *
  4   |  * Drives the same Vite-served React bundle that the Tauri webview loads,
  5   |  * via the Tauri-IPC mock. Real-shell screenshots taken separately by QA
  6   |  * are the primary evidence; this suite is supplementary AC verification +
  7   |  * stress test capture.
  8   |  */
  9   | import { test, expect } from '@playwright/test';
  10  | import path from 'node:path';
  11  | import { fileURLToPath } from 'node:url';
  12  | 
  13  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  14  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  15  | const SHOTS = path.resolve(__dirname, '../../docs/features/replay-node-graph/screenshots');
  16  | 
  17  | async function focusBody(page: import('@playwright/test').Page) {
  18  |   await page.locator('body').click({ position: { x: 5, y: 5 } });
  19  | }
  20  | 
  21  | test.describe('replay-node-graph: AC verification', () => {
  22  |   test.beforeEach(async ({ page }) => {
  23  |     await page.addInitScript({ path: MOCK_PATH });
  24  |   });
  25  | 
  26  |   test('AC1+AC10: Replay shell mounts and renders first frame', async ({ page }) => {
  27  |     const t0 = Date.now();
  28  |     await page.goto('/?mode=replay');
  29  |     await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
  30  |     await page.waitForSelector('[data-testid=timeline-view]', { timeout: 5000 });
  31  |     const elapsed = Date.now() - t0;
  32  |     expect(elapsed).toBeLessThan(5000);
  33  |     const rows = await page.locator('[data-testid=timeline-row]').count();
  34  |     expect(rows).toBeGreaterThan(0);
  35  |   });
  36  | 
  37  |   test('AC3+AC4: ←/→ step ±1 frame', async ({ page }) => {
  38  |     await page.goto('/?mode=replay');
  39  |     await page.waitForSelector('[data-testid=replay-shell]');
  40  |     await focusBody(page);
  41  |     await page.waitForTimeout(100);
  42  |     const initial = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
  43  |     await page.keyboard.press('ArrowRight');
  44  |     await page.keyboard.press('ArrowRight');
  45  |     await page.waitForTimeout(100);
  46  |     const after = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
  47  |     expect(Number(after)).toBeGreaterThan(Number(initial ?? 0));
  48  |     await page.keyboard.press('ArrowLeft');
  49  |     await page.waitForTimeout(100);
  50  |     const back = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
  51  |     expect(Number(back)).toBe(Number(after) - 1);
  52  |   });
  53  | 
  54  |   test('AC5: number keys 1–5 set speed presets', async ({ page }) => {
  55  |     await page.goto('/?mode=replay');
  56  |     await page.waitForSelector('[data-testid=replay-shell]');
  57  |     await focusBody(page);
  58  |     await page.keyboard.press('5'); // → 8×
  59  |     await page.waitForTimeout(150);
  60  |     const isActive = await page.locator('[data-testid=speed-8]').evaluate((el) => el.classList.contains('active'));
  61  |     expect(isActive).toBe(true);
  62  |   });
  63  | 
  64  |   test('AC15+AC18: clicking a file_edit row opens drawer with diff body', async ({ page }) => {
  65  |     await page.goto('/?mode=replay');
> 66  |     await page.waitForSelector('[data-testid=replay-shell]');
      |                ^ Error: page.waitForSelector: Test timeout of 30000ms exceeded.
  67  |     const editRow = page.locator('[data-testid=timeline-row][data-kind=file_edit]').first();
  68  |     await editRow.scrollIntoViewIfNeeded();
  69  |     await editRow.click();
  70  |     await page.waitForSelector('[data-testid=node-drawer]', { timeout: 3000 });
  71  |     await page.waitForSelector('[data-testid=file-edit-body]', { timeout: 3000 });
  72  |     await page.waitForTimeout(500);
  73  |     await page.screenshot({ path: path.join(SHOTS, 'qa-drawer-file-edit.png'), fullPage: false });
  74  |   });
  75  | 
  76  |   test('AC22+AC24: / opens search overlay; results appear', async ({ page }) => {
  77  |     await page.goto('/?mode=replay');
  78  |     await page.waitForSelector('[data-testid=replay-shell]');
  79  |     await focusBody(page);
  80  |     await page.waitForTimeout(150);
  81  |     await page.keyboard.press('/');
  82  |     await page.waitForSelector('[data-testid=search-overlay]', { timeout: 3000 });
  83  |     await page.locator('[data-testid=search-input]').fill('lexer');
  84  |     await page.waitForTimeout(250);
  85  |     const results = await page.locator('[data-testid=search-result]').count();
  86  |     expect(results).toBeGreaterThan(0);
  87  |   });
  88  | 
  89  |   test('AC35+AC36: T key toggles Timeline ⇄ Graph', async ({ page }) => {
  90  |     await page.goto('/?mode=replay');
  91  |     await page.waitForSelector('[data-testid=timeline-view]');
  92  |     await focusBody(page);
  93  |     await page.keyboard.press('t');
  94  |     await page.waitForSelector('[data-testid=graph-view]', { timeout: 3000 });
  95  |     await page.keyboard.press('t');
  96  |     await page.waitForSelector('[data-testid=timeline-view]', { timeout: 3000 });
  97  |   });
  98  | 
  99  |   test('Showcase: capture hero shots — Timeline, Graph, Drawer', async ({ page }) => {
  100 |     await page.goto('/?mode=replay');
  101 |     await page.waitForSelector('[data-testid=replay-shell]');
  102 |     await page.waitForTimeout(500);
  103 |     await page.screenshot({ path: path.join(SHOTS, 'qa-hero-timeline.png'), fullPage: false });
  104 |     await focusBody(page);
  105 |     await page.keyboard.press('t');
  106 |     await page.waitForSelector('[data-testid=graph-view]');
  107 |     await page.waitForTimeout(900);
  108 |     await page.screenshot({ path: path.join(SHOTS, 'qa-hero-graph.png'), fullPage: false });
  109 |     await page.keyboard.press('t');
  110 |     await page.waitForSelector('[data-testid=timeline-view]');
  111 |     const editRow = page.locator('[data-testid=timeline-row][data-kind=file_edit]').first();
  112 |     await editRow.click();
  113 |     await page.waitForSelector('[data-testid=node-drawer]');
  114 |     await page.waitForTimeout(500);
  115 |     await page.screenshot({ path: path.join(SHOTS, 'qa-hero-drawer-open.png'), fullPage: false });
  116 |   });
  117 | });
  118 | 
  119 | test.describe('replay-node-graph: stress test (large session fallback)', () => {
  120 |   test('Graph view renders 3000-span synthetic session via vertical-strip fallback', async ({ page }) => {
  121 |     await page.addInitScript({ path: MOCK_PATH });
  122 |     await page.addInitScript(() => {
  123 |       const N = 3000;
  124 |       const sid = '99999999-9999-9999-9999-999999999999';
  125 |       const now = Date.now();
  126 |       const spans: any[] = [];
  127 |       for (let i = 0; i < N; i += 1) {
  128 |         spans.push({
  129 |           id: `bigspan-${i}`,
  130 |           sessionId: sid,
  131 |           timestamp: now - (N - i) * 1000,
  132 |           isSidechain: false,
  133 |           durationMs: 10,
  134 |           action: i % 4 === 0
  135 |             ? { kind: 'user_message', text: `msg ${i}`, isMeta: false }
  136 |             : i % 4 === 1
  137 |               ? { kind: 'assistant_text', text: `reply ${i}` }
  138 |               : i % 4 === 2
  139 |                 ? { kind: 'bash', command: `echo ${i}`, exitCode: 0, stdout: '', timedOut: false }
  140 |                 : { kind: 'file_read', filePath: `/tmp/f${i}.txt`, offset: 1, limit: 10, bytesReturned: 100 },
  141 |           raw: {},
  142 |         });
  143 |       }
  144 |       const f = (window as any).__MOCK_FIXTURE__;
  145 |       f.sessions.unshift({
  146 |         id: sid, source: 'claude-code',
  147 |         cwd: '/Users/dev/big', gitBranch: 'main',
  148 |         startedAt: now - N * 1000, lastActivityAt: now,
  149 |         spanCount: N, unparsedCount: 0,
  150 |         filePath: `/Users/dev/.claude/projects/big/${sid}.jsonl`,
  151 |         jsonlVersion: '2.1.89',
  152 |       });
  153 |       f.spansBySession[sid] = spans;
  154 |     });
  155 |     await page.goto('/?mode=replay&view=graph');
  156 |     await page.waitForSelector('[data-testid=graph-view]', { timeout: 10000 });
  157 |     await page.waitForTimeout(2000);
  158 |     const singlePass = await page.locator('[data-testid=graph-view]').getAttribute('data-single-pass');
  159 |     expect(singlePass).toBe('true');
  160 |     const nodeCount = await page.locator('.react-flow__node').count();
  161 |     expect(nodeCount).toBeGreaterThan(0);
  162 |     const minimapBg = await page.evaluate(() => {
  163 |       const mm = document.querySelector('.react-flow__minimap');
  164 |       if (!mm) return null;
  165 |       return getComputedStyle(mm as HTMLElement).backgroundColor;
  166 |     });
```