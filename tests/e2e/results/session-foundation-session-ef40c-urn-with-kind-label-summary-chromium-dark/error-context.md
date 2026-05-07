# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: variant rendering >> renders subagent_return with kind label + summary
- Location: tests/e2e/session-foundation.spec.ts:120:5

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('[data-kind="subagent_return"]').first().locator('.span-summary')
Expected pattern: /Implementation complete/
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('[data-kind="subagent_return"]').first().locator('.span-summary')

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
        - generic [ref=e233]: 5:05:26 PM · +00:00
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
  23  |   '../../docs/features/session-foundation/screenshots',
  24  | );
  25  | const VIDS_DIR = path.resolve(
  26  |   __dirname,
  27  |   '../../docs/features/session-foundation/videos',
  28  | );
  29  | 
  30  | test.beforeEach(async ({ page }) => {
  31  |   await page.addInitScript({ path: MOCK_PATH });
  32  | });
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
> 123 |       await expect(row.locator('.span-summary')).toContainText(summaryRe);
      |                                                  ^ Error: expect(locator).toContainText(expected) failed
  124 |       await expect(row.locator('.span-kind')).toBeVisible();
  125 |     });
  126 |   }
  127 | 
  128 |   test('mcp / skill / subagent kind labels use distinct colors', async ({ page }) => {
  129 |     const mcpColor = await page
  130 |       .locator('[data-kind="mcp_tool_call"]')
  131 |       .first()
  132 |       .locator('.span-kind')
  133 |       .evaluate((el) => getComputedStyle(el).color);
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
```