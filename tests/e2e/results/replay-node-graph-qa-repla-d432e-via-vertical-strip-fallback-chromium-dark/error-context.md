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
      - tab "Live" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Live
        - generic [ref=e11]: 3 + 2
      - tab "Ended" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Ended
        - generic [ref=e14]: "1"
    - listbox "Sessions" [ref=e16]:
      - option "session live big cc msg 2996 /Users/dev/big · main · 3000 spans · 10s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/big" [ref=e23]: big
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "msg 2996 — From first user message" [ref=e25]: msg 2996
        - generic [ref=e26]: /Users/dev/big · main · 3000 spans · 10s ago
      - option "session live jq-rewrite cc Refactor the jq lexer to be allocation-free, please. /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 13s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/dev/code/jq-rewrite" [ref=e33]: jq-rewrite
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e35]: Refactor the jq lexer to be allocation-free, please.
        - generic [ref=e36]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 13s ago
      - option "session live brand-new cc (no preview) /Users/dev/work/brand-new · 0 spans · 11s ago" [ref=e38] [cursor=pointer]:
        - generic [ref=e39]:
          - generic "session live" [ref=e40]:
            - generic [ref=e42]: LIVE
          - generic "/Users/dev/work/brand-new" [ref=e43]: brand-new
          - 'generic "source: claude-code" [ref=e44]': cc
        - generic "No first-user-message preview yet" [ref=e45]: (no preview)
        - generic [ref=e46]: /Users/dev/work/brand-new · 0 spans · 11s ago
      - generic [ref=e47]:
        - generic: IDLE
        - option "session idle pdf-tools cc Build a tiny PDF page-counter CLI. /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago" [ref=e48] [cursor=pointer]:
          - generic [ref=e49]:
            - generic "session idle" [ref=e50]:
              - generic [ref=e52]: IDLE
            - generic "/Users/dev/scratch/pdf-tools" [ref=e53]: pdf-tools
            - 'generic "source: claude-code" [ref=e54]': cc
          - generic "Build a tiny PDF page-counter CLI. — From first user message" [ref=e55]: Build a tiny PDF page-counter CLI.
          - generic [ref=e56]: /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago
      - option "session idle legacy-app cc ⚠ Look at this file. /Users/dev/work/legacy-app · 3 spans · 25m ago" [ref=e58] [cursor=pointer]:
        - generic [ref=e59]:
          - generic "session idle" [ref=e60]:
            - generic [ref=e62]: IDLE
          - generic "/Users/dev/work/legacy-app" [ref=e63]: legacy-app
          - 'generic "source: claude-code" [ref=e64]': cc
          - generic "4 unparsed entries — see right pane." [ref=e65]: ⚠
        - generic "Look at this file. — From first user message" [ref=e66]: Look at this file.
        - generic [ref=e67]: /Users/dev/work/legacy-app · 3 spans · 25m ago
  - main [ref=e68]:
    - generic [ref=e69]:
      - button "Flow" [ref=e70] [cursor=pointer]
      - button "Replay" [ref=e71] [cursor=pointer]
      - button "Overview" [ref=e72] [cursor=pointer]
    - generic [ref=e73]:
      - generic [ref=e74]:
        - generic [ref=e75]:
          - generic "msg 2996 — From first user message" [ref=e76]: msg 2996
          - generic "session active" [ref=e77]:
            - generic [ref=e78]: ACTIVE
        - generic [ref=e79]:
          - generic [ref=e80]: /Users/dev/big
          - text: · main
      - button "MAIN AGENT" [ref=e81] [cursor=pointer]:
        - generic [ref=e82]:
          - generic [ref=e83]: MAIN AGENT
          - generic "main agent active" [ref=e84]:
            - generic [ref=e85]: ACTIVE
        - generic [ref=e88]:
          - generic [ref=e89]:
            - generic [ref=e90]: "3000"
            - generic [ref=e91]: spans
          - generic [ref=e92]: ·
          - generic [ref=e93]:
            - generic [ref=e94]: "0"
            - generic [ref=e95]: files
          - generic [ref=e96]: ·
          - generic [ref=e97]:
            - generic [ref=e98]: "0"
            - generic [ref=e99]: tok
          - generic [ref=e100]: ·
          - generic [ref=e101]:
            - generic [ref=e102]: started
            - generic [ref=e103]: 50m ago
        - 'status "Now: READ, /tmp/f2999.txt, 11s ago" [ref=e104]':
          - generic [ref=e105]:
            - img [ref=e106]
            - generic [ref=e109]: READ
            - generic [ref=e110]: 11s ago
          - paragraph [ref=e111]: /tmp/f2999.txt
      - region "SUB-AGENTS" [ref=e112]:
        - generic [ref=e114]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e115]:
          - generic [ref=e116]:
            - tablist "Sub-agent status filter" [ref=e117]:
              - tab "Active 0 sub-agents" [selected] [ref=e118]:
                - generic [ref=e119]: Active
                - generic [ref=e120]: "0"
                - generic [ref=e121]: 0 sub-agents
              - tab "All 0 sub-agents" [disabled] [ref=e122]:
                - generic [ref=e123]: All
                - generic [ref=e124]: "0"
                - generic [ref=e125]: 0 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e126]:
                - generic [ref=e127]: Done
                - generic [ref=e128]: "0"
                - generic [ref=e129]: 0 sub-agents
              - tab "Failed 0 sub-agents" [disabled] [ref=e130]:
                - generic [ref=e131]: Failed
                - generic [ref=e132]: "0"
                - generic [ref=e133]: 0 sub-agents
            - generic [ref=e134]: 0 total
        - region "Agent roster" [ref=e135]:
          - status "pm, idle" [ref=e136]:
            - generic [ref=e139]: PM
            - generic [ref=e141]: —
            - generic [ref=e142]: —
          - status "designer, idle" [ref=e143]:
            - generic [ref=e146]: DESIGNER
            - generic [ref=e148]: —
            - generic [ref=e149]: —
          - status "dev, idle" [ref=e150]:
            - generic [ref=e153]: DEV
            - generic [ref=e155]: —
            - generic [ref=e156]: —
          - status "qa, idle" [ref=e157]:
            - generic [ref=e160]: QA
            - generic [ref=e162]: —
            - generic [ref=e163]: —
          - status "reviewer, idle" [ref=e164]:
            - generic [ref=e167]: REVIEWER
            - generic [ref=e169]: —
            - generic [ref=e170]: —
        - generic [ref=e171]: No Task sub-agents have been dispatched yet.
      - region "Files touched" [ref=e172]:
        - generic [ref=e173]:
          - generic [ref=e174]: FILES TOUCHED
          - generic [ref=e175]: (0)
        - generic [ref=e176]: No files touched yet.
      - img "Activity over the last minute" [ref=e177]:
        - generic [ref=e179]: main
  - complementary [ref=e230]:
    - complementary "Inspector" [ref=e231]:
      - separator "Resize inspector" [ref=e232]
      - generic [ref=e234]:
        - generic [ref=e235]:
          - heading "Inspector" [level=2] [ref=e236]
          - navigation "Breadcrumb" [ref=e237]:
            - generic [ref=e238]: big
          - button "Collapse inspector" [ref=e239] [cursor=pointer]:
            - img [ref=e240]
        - generic [ref=e242]: Auto-following · step 1
      - generic [ref=e243]:
        - generic [ref=e244]:
          - img [ref=e245]
          - generic [ref=e248]: USER
          - generic [ref=e249]: step 1 / 3,000
          - generic [ref=e250]: +0:00
        - generic "msg 0" [ref=e251]
        - generic [ref=e252]: 5:29:39 PM · +00:00 · 10 ms
      - generic [ref=e254]: msg 0
      - generic [ref=e255]:
        - generic [ref=e256]: ACTIONS
        - generic [ref=e257]:
          - button "Copy text" [ref=e258] [cursor=pointer]:
            - generic [ref=e259]: 📋
            - generic [ref=e260]: Copy text
          - button "Previous step" [disabled] [ref=e261] [cursor=pointer]: ◀
          - button "Next step" [ref=e262] [cursor=pointer]: ▶
      - generic [ref=e263]:
        - generic [ref=e264]: CONTEXT
        - generic [ref=e265]:
          - generic [ref=e266]:
            - generic [ref=e267]: ◀
            - generic [ref=e268]: no prev step
          - generic [ref=e269]:
            - generic [ref=e270]: ▶
            - generic [ref=e271]: ASSISTANT
            - generic "reply 1" [ref=e272]
  - contentinfo [ref=e273]:
    - generic "msg 0" [ref=e274]:
      - generic [ref=e275]: "Selection: USER"
      - generic [ref=e276]: · "msg 0"
    - generic [ref=e277]: ↑↓ navigate
    - generic [ref=e278]: Enter open
    - generic [ref=e279]: ⌘R rescan
    - generic [ref=e280]: ⌘⇧D theme
    - generic [ref=e281]: ⌘B inspector
    - generic [ref=e282]: Space play
    - generic [ref=e283]: ← → step
    - generic [ref=e284]: T toggle view
    - generic [ref=e285]: / search
    - generic [ref=e286]: 6 sessions, 3 live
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