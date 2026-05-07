# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: variant rendering >> mcp / skill / subagent kind labels use distinct colors
- Location: tests/e2e/session-foundation.spec.ts:128:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.evaluate: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-kind="mcp_tool_call"]').first().locator('.span-kind')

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
        - generic [ref=e226]: 5:06:14 PM · +00:00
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
  33  | 
  34  | test.describe('session-foundation: list rendering', () => {
  35  |   test('AC1: lists all fixture sessions on first paint', async ({ page }) => {
  36  |     await page.goto('/');
  37  |     const rows = page.getByTestId('session-row');
  38  |     await expect(rows).toHaveCount(5);
  39  |     await expect(page.locator('.left-header')).toContainText('Sessions');
  40  |     await expect(page.locator('.left-header')).toContainText('5');
  41  |   });
  42  | 
  43  |   test('AC: derived state badges — LIVE / IDLE / ENDED', async ({ page }) => {
  44  |     await page.goto('/');
  45  |     const rows = page.getByTestId('session-row');
  46  |     await expect(
  47  |       rows.filter({ hasText: 'jq-rewrite' }).locator('.badge'),
  48  |     ).toHaveText(/live/i);
  49  |     await expect(
  50  |       rows.filter({ hasText: 'pdf-tools' }).locator('.badge'),
  51  |     ).toHaveText(/idle/i);
  52  |     await expect(
  53  |       rows.filter({ hasText: 'doc-cleanup' }).locator('.badge'),
  54  |     ).toHaveText(/ended/i);
  55  |   });
  56  | 
  57  |   test('default-selects most-recent session and shows its spans', async ({ page }) => {
  58  |     await page.goto('/');
  59  |     await expect(page.locator('.right-title')).toContainText('jq-rewrite');
  60  |     await expect(page.locator('[data-kind]').first()).toBeVisible();
  61  |   });
  62  | });
  63  | 
  64  | test.describe('session-foundation: clicking a session populates the right pane', () => {
  65  |   test('clicking the IDLE row swaps the right pane', async ({ page }) => {
  66  |     await page.goto('/');
  67  |     await page.getByTestId('session-row').filter({ hasText: 'pdf-tools' }).click();
  68  |     await expect(page.locator('.right-title')).toContainText('pdf-tools');
  69  |     await expect(page.locator('[data-kind="bash"]')).toBeVisible();
  70  |   });
  71  | 
  72  |   test('clicking the partial-parse session reveals the banner + unknown rows', async ({ page }) => {
  73  |     await page.goto('/');
  74  |     await page.getByTestId('session-row').filter({ hasText: 'legacy-app' }).click();
  75  |     await expect(page.locator('.partial-parse-banner')).toBeVisible();
  76  |     await expect(page.locator('.partial-parse-banner')).toContainText('4');
  77  |     await expect(page.locator('[data-kind="unknown"]').first()).toBeVisible();
  78  |   });
  79  | 
  80  |   test('clicking the empty (zero-span) session shows the waiting state', async ({ page }) => {
  81  |     await page.goto('/');
  82  |     await page.getByTestId('session-row').filter({ hasText: 'brand-new' }).click();
  83  |     await expect(page.locator('.right-empty')).toContainText(/waiting/i);
  84  |   });
  85  | 
  86  |   test('partial-parse warn glyph appears on the row', async ({ page }) => {
  87  |     await page.goto('/');
  88  |     const warnRow = page.getByTestId('session-row').filter({ hasText: 'legacy-app' });
  89  |     await expect(warnRow.locator('.session-warn')).toBeVisible();
  90  |   });
  91  | });
  92  | 
  93  | test.describe('session-foundation: variant rendering', () => {
  94  |   test.beforeEach(async ({ page }) => {
  95  |     await page.goto('/');
  96  |   });
  97  | 
  98  |   const cases: Array<[string, string | RegExp]> = [
  99  |     ['user_message', /Refactor the jq lexer/],
  100 |     ['assistant_text', /lexer/],
  101 |     ['assistant_thinking', /Thinking/],
  102 |     ['file_read', /lexer\.rs/],
  103 |     ['file_edit', /lexer\.rs/],
  104 |     ['file_write', /zero_copy\.rs/],
  105 |     ['bash', /cargo test/],
  106 |     ['skill_invoke', /superpowers:tdd/],
  107 |     ['mcp_tool_call', /linear-mcp · createIssue/],
  108 |     ['subagent_dispatch', /dev/],
  109 |     ['subagent_return', /Implementation complete/],
  110 |     ['todo_update', /3 items/],
  111 |     ['web_fetch', /jqlang\.org/],
  112 |     ['web_search', /rust zero copy lexer/],
  113 |     ['grep', /alloc/],
  114 |     ['glob', /\*\*\/\*\.rs/],
  115 |     ['hook_fired', /PreToolUse/],
  116 |     ['tool_other', /custom-linter/],
  117 |   ];
  118 | 
  119 |   for (const [kind, summaryRe] of cases) {
  120 |     test(`renders ${kind} with kind label + summary`, async ({ page }) => {
  121 |       const row = page.locator(`[data-kind="${kind}"]`).first();
  122 |       await expect(row).toBeVisible({ timeout: 5_000 });
  123 |       await expect(row.locator('.span-summary')).toContainText(summaryRe);
  124 |       await expect(row.locator('.span-kind')).toBeVisible();
  125 |     });
  126 |   }
  127 | 
  128 |   test('mcp / skill / subagent kind labels use distinct colors', async ({ page }) => {
  129 |     const mcpColor = await page
  130 |       .locator('[data-kind="mcp_tool_call"]')
  131 |       .first()
  132 |       .locator('.span-kind')
> 133 |       .evaluate((el) => getComputedStyle(el).color);
      |        ^ Error: locator.evaluate: Test timeout of 30000ms exceeded.
  134 |     const skillColor = await page
  135 |       .locator('[data-kind="skill_invoke"]')
  136 |       .first()
  137 |       .locator('.span-kind')
  138 |       .evaluate((el) => getComputedStyle(el).color);
  139 |     const subagentColor = await page
  140 |       .locator('[data-kind="subagent_dispatch"]')
  141 |       .first()
  142 |       .locator('.span-kind')
  143 |       .evaluate((el) => getComputedStyle(el).color);
  144 |     expect(mcpColor).not.toBe(skillColor);
  145 |     expect(skillColor).not.toBe(subagentColor);
  146 |     expect(mcpColor).not.toBe(subagentColor);
  147 |   });
  148 | 
  149 |   test('clicking a row expands the body (mcp args become visible)', async ({ page }) => {
  150 |     const row = page.locator('[data-kind="mcp_tool_call"]').first();
  151 |     await row.click();
  152 |     await expect(row.locator('.span-body')).toBeVisible();
  153 |     await expect(row.locator('.span-body')).toContainText('lexer perf');
  154 |     await expect(row.locator('.span-body')).toContainText('MAI-2231');
  155 |   });
  156 | 
  157 |   test('sidechain spans get the sidechain visual marker', async ({ page }) => {
  158 |     await expect(page.locator('.span-row.sidechain').first()).toBeVisible();
  159 |   });
  160 | });
  161 | 
  162 | test.describe('session-foundation: showcase capture', () => {
  163 |   test('hero shots + demo video', async ({ page }) => {
  164 |     fs.mkdirSync(SHOTS_DIR, { recursive: true });
  165 |     fs.mkdirSync(VIDS_DIR, { recursive: true });
  166 | 
  167 |     await page.goto('/');
  168 |     await page.waitForSelector('[data-testid="session-row"]');
  169 | 
  170 |     await page.screenshot({
  171 |       path: path.join(SHOTS_DIR, '01-populated-list-and-rich-spans.png'),
  172 |     });
  173 | 
  174 |     const rightPane = page.locator('.right-pane');
  175 |     await rightPane.screenshot({
  176 |       path: path.join(SHOTS_DIR, '02-variant-rendering-closeup.png'),
  177 |     });
  178 | 
  179 |     await page.getByTestId('session-row').filter({ hasText: 'legacy-app' }).click();
  180 |     await page.waitForSelector('.partial-parse-banner');
  181 |     await page.screenshot({
  182 |       path: path.join(SHOTS_DIR, '03-partial-parse-banner.png'),
  183 |     });
  184 | 
  185 |     await page.getByTestId('session-row').filter({ hasText: 'brand-new' }).click();
  186 |     await page.waitForSelector('.right-empty');
  187 |     await page.screenshot({
  188 |       path: path.join(SHOTS_DIR, '04-empty-session-waiting.png'),
  189 |     });
  190 | 
  191 |     await page.getByTestId('session-row').filter({ hasText: 'doc-cleanup' }).click();
  192 |     await page.waitForTimeout(150);
  193 |     await page.screenshot({
  194 |       path: path.join(SHOTS_DIR, '05-ended-session-detail.png'),
  195 |     });
  196 | 
  197 |     // Demo flow that the recorded video will capture.
  198 |     await page.getByTestId('session-row').filter({ hasText: 'jq-rewrite' }).click();
  199 |     await page.waitForTimeout(300);
  200 |     await page.locator('[data-kind="mcp_tool_call"]').first().click();
  201 |     await page.waitForTimeout(400);
  202 |     await page.locator('[data-kind="bash"]').first().click();
  203 |     await page.waitForTimeout(400);
  204 |     await page.locator('[data-kind="todo_update"]').first().click();
  205 |     await page.waitForTimeout(400);
  206 |     await page.getByTestId('session-row').filter({ hasText: 'pdf-tools' }).click();
  207 |     await page.waitForTimeout(500);
  208 |   });
  209 | });
  210 | 
  211 | test.describe('session-foundation: live update path', () => {
  212 |   test('emitting session-list-changed re-pulls list_sessions', async ({ page }) => {
  213 |     await page.goto('/');
  214 |     await expect(page.getByTestId('session-row')).toHaveCount(5);
  215 |     await page.evaluate(() => {
  216 |       const f = (window as any).__MOCK_FIXTURE__;
  217 |       const next = f.sessions.slice(0, 3);
  218 |       (window as any).__MOCK_SET_SESSIONS__(next);
  219 |     });
  220 |     await expect(page.getByTestId('session-row')).toHaveCount(3);
  221 |   });
  222 | });
  223 | 
  224 | test.describe('session-foundation: perf', () => {
  225 |   test('first session row is in the DOM within 2s of navigation', async ({ page }) => {
  226 |     const t0 = Date.now();
  227 |     await page.goto('/');
  228 |     await page.waitForSelector('[data-testid="session-row"]');
  229 |     const elapsed = Date.now() - t0;
  230 |     expect(elapsed).toBeLessThan(2000);
  231 |     test.info().annotations.push({
  232 |       type: 'perf:firstPaintMs',
  233 |       description: String(elapsed),
```