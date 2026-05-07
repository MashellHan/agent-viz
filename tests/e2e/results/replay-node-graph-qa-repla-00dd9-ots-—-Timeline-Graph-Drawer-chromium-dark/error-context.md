# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-node-graph-qa.spec.ts >> replay-node-graph: AC verification >> Showcase: capture hero shots — Timeline, Graph, Drawer
- Location: tests/e2e/replay-node-graph-qa.spec.ts:99:3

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
        - generic [ref=e226]: 5:01:55 PM · +00:00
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
  66  |     await page.waitForSelector('[data-testid=replay-shell]');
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
> 101 |     await page.waitForSelector('[data-testid=replay-shell]');
      |                ^ Error: page.waitForSelector: Test timeout of 30000ms exceeded.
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
  167 |     expect(minimapBg).not.toBe('rgb(255, 255, 255)');
  168 |     await page.screenshot({ path: path.join(SHOTS, 'qa-graph-large-session.png'), fullPage: false });
  169 |   });
  170 | });
  171 | 
```