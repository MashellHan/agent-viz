# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: clicking a session populates the right pane >> clicking the empty (zero-span) session shows the waiting state
- Location: tests/e2e/session-foundation.spec.ts:80:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('.right-empty')
Expected pattern: /waiting/i
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('.right-empty')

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
      - option "session live Refactor the jq lexer to be allocation-free, please. cc jq-rewrite /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago" [ref=e20] [cursor=pointer]:
        - generic [ref=e21]:
          - generic "session live" [ref=e22]:
            - generic [ref=e24]: LIVE
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e25]: Refactor the jq lexer to be allocation-free, please.
          - 'generic "source: claude-code" [ref=e26]': cc
        - generic "/Users/dev/code/jq-rewrite" [ref=e27]: jq-rewrite
        - generic [ref=e28]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago
      - option "session live (no preview) cc brand-new /Users/dev/work/brand-new · 0 spans · 1s ago" [active] [selected] [ref=e29] [cursor=pointer]:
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
          - generic "brand-new — From cwd basename" [ref=e45]: brand-new
          - generic "session active" [ref=e46]:
            - generic [ref=e47]: ACTIVE
        - generic [ref=e49]: /Users/dev/work/brand-new
      - generic [ref=e50]:
        - generic [ref=e51]:
          - generic [ref=e52]: MAIN AGENT
          - generic "main agent active" [ref=e53]:
            - generic [ref=e54]: ACTIVE
        - generic "brand-new" [ref=e55]
      - group "sub-agent status filter" [ref=e56]:
        - generic [ref=e57]: SUB-AGENTS
        - generic [ref=e58]:
          - button "0 active" [ref=e59] [cursor=pointer]:
            - generic [ref=e61]: 0 active
          - button "0 done" [ref=e62] [cursor=pointer]:
            - generic [ref=e64]: 0 done
          - button "0 failed" [ref=e65] [cursor=pointer]:
            - generic [ref=e67]: 0 failed
          - button "0 stuck" [ref=e68] [cursor=pointer]:
            - generic [ref=e70]: 0 stuck
        - generic [ref=e71]: 0 total
      - generic [ref=e73]: No sub-agents match this filter.
      - region "Files touched" [ref=e74]:
        - generic [ref=e75]:
          - generic [ref=e76]: FILES TOUCHED
          - generic [ref=e77]: (0)
        - generic [ref=e78]: No files touched yet.
      - img "Activity over the last minute" [ref=e79]:
        - generic [ref=e81]: main
  - complementary [ref=e83]:
    - complementary "Inspector" [ref=e84]:
      - separator [ref=e85]
      - generic [ref=e86]:
        - generic [ref=e87]:
          - heading "Inspector" [level=2] [ref=e88]
          - navigation "Breadcrumb" [ref=e89]:
            - generic [ref=e90]: brand-new
          - button "Collapse inspector" [ref=e91] [cursor=pointer]:
            - img [ref=e92]
        - generic [ref=e94]: Pick anything to inspect
      - generic [ref=e95]:
        - img [ref=e96]
        - paragraph [ref=e98]: Click any node, lane, or agent card to see details.
        - paragraph [ref=e99]: Or hit Space to play.
  - contentinfo [ref=e100]:
    - generic [ref=e101]:
      - generic [ref=e102]: "Selection:"
      - generic [ref=e103]: (none)
    - generic [ref=e104]: ↑↓ navigate
    - generic [ref=e105]: Enter open
    - generic [ref=e106]: ⌘R rescan
    - generic [ref=e107]: ⌘⇧D theme
    - generic [ref=e108]: ⌘B inspector
    - generic [ref=e109]: Space play
    - generic [ref=e110]: ← → step
    - generic [ref=e111]: T toggle view
    - generic [ref=e112]: / search
    - generic [ref=e113]: 5 sessions, 2 live
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import path from 'node:path';
  3   | import fs from 'node:fs';
  4   | import { fileURLToPath } from 'node:url';
  5   | 
  6   | /**
  7   |  * session-foundation e2e — drives the Vite dev server with mocked Tauri IPC
  8   |  * (see tests/e2e/fixtures/init-mock.js). Verifies the data plane surfaces
  9   |  * called out in 00-spec.md acceptance criteria and the variant rendering
  10  |  * table in 02-design.md.
  11  |  *
  12  |  * The Tauri shell itself is NOT exercised here (tauri-driver in CI is
  13  |  * brittle). Tauri-shell validation is performed manually at milestone
  14  |  * gates and documented in 04-qa-report.md.
  15  |  */
  16  | 
  17  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  18  | 
  19  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  20  | 
  21  | const SHOTS_DIR = path.resolve(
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
> 83  |     await expect(page.locator('.right-empty')).toContainText(/waiting/i);
      |                                                ^ Error: expect(locator).toContainText(expected) failed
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
```