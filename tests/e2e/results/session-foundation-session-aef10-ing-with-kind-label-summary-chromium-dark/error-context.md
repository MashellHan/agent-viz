# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: variant rendering >> renders assistant_thinking with kind label + summary
- Location: tests/e2e/session-foundation.spec.ts:120:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-kind="assistant_thinking"]').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-kind="assistant_thinking"]').first()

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
        - generic [ref=e126]: 6:48:24 PM · +00:00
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
  22  |   __dirname,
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
> 122 |       await expect(row).toBeVisible({ timeout: 5_000 });
      |                         ^ Error: expect(locator).toBeVisible() failed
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
```