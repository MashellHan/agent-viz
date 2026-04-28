# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-node-graph-qa.spec.ts >> replay-node-graph: stress test (large session fallback) >> Graph view renders 3000-span synthetic session via vertical-strip fallback
- Location: tests/e2e/replay-node-graph-qa.spec.ts:120:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.
Call log:
  - waiting for locator('[data-testid=graph-view]') to be visible

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 6 · 3 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Active" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Active
        - generic [ref=e11]: "3"
      - tab "Idle" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Idle
        - generic [ref=e14]: "2"
      - tab "Ended" [ref=e15] [cursor=pointer]:
        - generic [ref=e16]: Ended
        - generic [ref=e17]: "1"
    - listbox "Sessions" [ref=e19]:
      - option "session live msg 0 cc big /Users/dev/big · main · 3000 spans · 0s ago" [selected] [ref=e20] [cursor=pointer]:
        - generic [ref=e21]:
          - generic "session live" [ref=e22]:
            - generic [ref=e24]: LIVE
          - generic "msg 0 — From first user message" [ref=e25]: msg 0
          - 'generic "source: claude-code" [ref=e26]': cc
        - generic "/Users/dev/big" [ref=e27]: big
        - generic [ref=e28]: /Users/dev/big · main · 3000 spans · 0s ago
      - option "session live (no preview) cc jq-rewrite /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago" [ref=e29] [cursor=pointer]:
        - generic [ref=e30]:
          - generic "session live" [ref=e31]:
            - generic [ref=e33]: LIVE
          - generic "No first-user-message preview yet" [ref=e34]: (no preview)
          - 'generic "source: claude-code" [ref=e35]': cc
        - generic "/Users/dev/code/jq-rewrite" [ref=e36]: jq-rewrite
        - generic [ref=e37]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago
      - option "session live (no preview) cc brand-new /Users/dev/work/brand-new · 0 spans · 1s ago" [ref=e38] [cursor=pointer]:
        - generic [ref=e39]:
          - generic "session live" [ref=e40]:
            - generic [ref=e42]: LIVE
          - generic "No first-user-message preview yet" [ref=e43]: (no preview)
          - 'generic "source: claude-code" [ref=e44]': cc
        - generic "/Users/dev/work/brand-new" [ref=e45]: brand-new
        - generic [ref=e46]: /Users/dev/work/brand-new · 0 spans · 1s ago
  - main [ref=e47]:
    - generic [ref=e48]:
      - button "Flow" [ref=e49] [cursor=pointer]
      - button "Overview" [ref=e50] [cursor=pointer]
    - generic [ref=e51]:
      - generic [ref=e52]:
        - generic [ref=e53]:
          - generic "msg 0 — From first user message" [ref=e54]: msg 0
          - generic "session active" [ref=e55]:
            - generic [ref=e56]: ACTIVE
        - generic [ref=e57]:
          - generic [ref=e58]: /Users/dev/big
          - text: · main
      - generic [ref=e59]:
        - generic [ref=e60]:
          - generic [ref=e61]: MAIN AGENT
          - generic "main agent active" [ref=e62]:
            - generic [ref=e63]: ACTIVE
        - generic "msg 0" [ref=e64]
      - group "sub-agent status filter" [ref=e65]:
        - generic [ref=e66]: SUB-AGENTS
        - generic [ref=e67]:
          - button "0 active" [ref=e68] [cursor=pointer]:
            - generic [ref=e70]: 0 active
          - button "0 done" [ref=e71] [cursor=pointer]:
            - generic [ref=e73]: 0 done
          - button "0 failed" [ref=e74] [cursor=pointer]:
            - generic [ref=e76]: 0 failed
          - button "0 stuck" [ref=e77] [cursor=pointer]:
            - generic [ref=e79]: 0 stuck
        - generic [ref=e80]: 0 total
      - generic [ref=e82]: No sub-agents match this filter.
      - region "Files touched" [ref=e83]:
        - generic [ref=e84]:
          - generic [ref=e85]: FILES TOUCHED
          - generic [ref=e86]: (0)
        - generic [ref=e87]: No files touched yet.
      - img "Activity over the last minute" [ref=e88]:
        - generic [ref=e90]: main
  - complementary [ref=e151]:
    - complementary "Inspector" [ref=e152]:
      - separator [ref=e153]
      - generic [ref=e154]:
        - generic [ref=e155]:
          - heading "Inspector" [level=2] [ref=e156]
          - navigation "Breadcrumb" [ref=e157]:
            - generic [ref=e158]: big
          - button "Collapse inspector" [ref=e159] [cursor=pointer]:
            - img [ref=e160]
        - generic [ref=e162]: Auto-following · step 1
      - generic [ref=e163]:
        - generic [ref=e164]:
          - img [ref=e165]
          - generic [ref=e168]: USER
          - generic [ref=e169]: step 1 / 3,000
          - generic [ref=e170]: +0:00
        - generic "msg 0" [ref=e171]
        - generic [ref=e172]: 6:01:28 PM · +00:00 · 10 ms
      - generic [ref=e174]: msg 0
      - generic [ref=e175]:
        - generic [ref=e176]: ACTIONS
        - generic [ref=e177]:
          - button "Copy text" [ref=e178] [cursor=pointer]:
            - generic [ref=e179]: 📋
            - generic [ref=e180]: Copy text
          - button "Previous step" [disabled] [ref=e181] [cursor=pointer]: ◀
          - button "Next step" [ref=e182] [cursor=pointer]: ▶
      - generic [ref=e183]:
        - generic [ref=e184]: CONTEXT
        - generic [ref=e185]:
          - generic [ref=e186]:
            - generic [ref=e187]: ◀
            - generic [ref=e188]: no prev step
          - generic [ref=e189]:
            - generic [ref=e190]: ▶
            - generic [ref=e191]: ASSISTANT
            - generic "reply 1" [ref=e192]
  - contentinfo [ref=e193]:
    - generic "msg 0" [ref=e194]:
      - generic [ref=e195]: "Selection: USER"
      - generic [ref=e196]: · "msg 0"
    - generic [ref=e197]: ↑↓ navigate
    - generic [ref=e198]: Enter open
    - generic [ref=e199]: ⌘R rescan
    - generic [ref=e200]: ⌘⇧D theme
    - generic [ref=e201]: ⌘B inspector
    - generic [ref=e202]: Space play
    - generic [ref=e203]: ← → step
    - generic [ref=e204]: T toggle view
    - generic [ref=e205]: / search
    - generic [ref=e206]: 6 sessions, 3 live
```

# Test source

```ts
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
> 156 |     await page.waitForSelector('[data-testid=graph-view]', { timeout: 10000 });
      |                ^ TimeoutError: page.waitForSelector: Timeout 10000ms exceeded.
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