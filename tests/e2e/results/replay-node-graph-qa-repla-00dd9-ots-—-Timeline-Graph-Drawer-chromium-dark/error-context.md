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
        - generic [ref=e126]: 6:45:57 PM · +00:00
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