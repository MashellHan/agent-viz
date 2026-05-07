# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: clicking a session populates the right pane >> clicking the IDLE row swaps the right pane
- Location: tests/e2e/session-foundation.spec.ts:65:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('.right-title')
Expected substring: "pdf-tools"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('.right-title')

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
      - option "session live jq-rewrite cc Refactor the jq lexer to be allocation-free, please. /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 8s ago" [ref=e18] [cursor=pointer]:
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
        - option "session idle pdf-tools cc Build a tiny PDF page-counter CLI. /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago" [active] [selected] [ref=e38] [cursor=pointer]:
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
          - generic "Build a tiny PDF page-counter CLI. — From first user message" [ref=e66]: Build a tiny PDF page-counter CLI.
          - generic "session idle" [ref=e67]:
            - generic [ref=e68]: IDLE
        - generic [ref=e69]:
          - generic [ref=e70]: /Users/dev/scratch/pdf-tools
          - text: · trunk
      - button "MAIN AGENT" [ref=e71] [cursor=pointer]:
        - generic [ref=e72]:
          - generic [ref=e73]: MAIN AGENT
          - generic "main agent idle" [ref=e74]:
            - generic [ref=e75]: IDLE
        - generic [ref=e78]:
          - generic [ref=e79]:
            - generic [ref=e80]: "4"
            - generic [ref=e81]: spans
          - generic [ref=e82]: ·
          - generic [ref=e83]:
            - generic [ref=e84]: "0"
            - generic [ref=e85]: files
          - generic [ref=e86]: ·
          - generic [ref=e87]:
            - generic [ref=e88]: "0"
            - generic [ref=e89]: tok
          - generic [ref=e90]: ·
          - generic [ref=e91]:
            - generic [ref=e92]: started
            - generic [ref=e93]: 1h ago
        - 'status "Now: ASSISTANT, Scaffold complete., 12m ago" [ref=e94]':
          - generic [ref=e95]:
            - img [ref=e96]
            - generic [ref=e98]: ASSISTANT
            - generic [ref=e99]: 12m ago
          - paragraph [ref=e100]: Scaffold complete.
      - region "SUB-AGENTS" [ref=e101]:
        - generic [ref=e103]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e104]:
          - generic [ref=e105]:
            - tablist "Sub-agent status filter" [ref=e106]:
              - tab "Active 0 sub-agents" [selected] [ref=e107]:
                - generic [ref=e108]: Active
                - generic [ref=e109]: "0"
                - generic [ref=e110]: 0 sub-agents
              - tab "All 0 sub-agents" [disabled] [ref=e111]:
                - generic [ref=e112]: All
                - generic [ref=e113]: "0"
                - generic [ref=e114]: 0 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e115]:
                - generic [ref=e116]: Done
                - generic [ref=e117]: "0"
                - generic [ref=e118]: 0 sub-agents
              - tab "Failed 0 sub-agents" [disabled] [ref=e119]:
                - generic [ref=e120]: Failed
                - generic [ref=e121]: "0"
                - generic [ref=e122]: 0 sub-agents
            - generic [ref=e123]: 0 total
        - region "Agent roster" [ref=e124]:
          - status "pm, idle" [ref=e125]:
            - generic [ref=e128]: PM
            - generic [ref=e130]: —
            - generic [ref=e131]: —
          - status "designer, idle" [ref=e132]:
            - generic [ref=e135]: DESIGNER
            - generic [ref=e137]: —
            - generic [ref=e138]: —
          - status "dev, idle" [ref=e139]:
            - generic [ref=e142]: DEV
            - generic [ref=e144]: —
            - generic [ref=e145]: —
          - status "qa, idle" [ref=e146]:
            - generic [ref=e149]: QA
            - generic [ref=e151]: —
            - generic [ref=e152]: —
          - status "reviewer, idle" [ref=e153]:
            - generic [ref=e156]: REVIEWER
            - generic [ref=e158]: —
            - generic [ref=e159]: —
        - generic [ref=e160]: No Task sub-agents have been dispatched yet.
      - region "Files touched" [ref=e161]:
        - generic [ref=e162]:
          - generic [ref=e163]: FILES TOUCHED
          - generic [ref=e164]: (0)
        - generic [ref=e165]: No files touched yet.
      - img "Activity over the last minute" [ref=e166]:
        - generic [ref=e168]: main
  - complementary [ref=e170]:
    - complementary "Inspector" [ref=e171]:
      - separator "Resize inspector" [ref=e172]
      - generic [ref=e174]:
        - generic [ref=e175]:
          - heading "Inspector" [level=2] [ref=e176]
          - navigation "Breadcrumb" [ref=e177]:
            - generic [ref=e178]: pdf-tools
          - button "Collapse inspector" [ref=e179] [cursor=pointer]:
            - img [ref=e180]
        - generic [ref=e182]: Auto-following · step 1
      - generic [ref=e183]:
        - generic [ref=e184]:
          - img [ref=e185]
          - generic [ref=e188]: USER
          - generic [ref=e189]: step 1 / 4
          - generic [ref=e190]: +0:00
        - generic "Build a tiny PDF page-counter CLI." [ref=e191]
        - generic [ref=e192]: 6:09:15 PM · +00:00
      - generic [ref=e194]: Build a tiny PDF page-counter CLI.
      - generic [ref=e195]:
        - generic [ref=e196]: ACTIONS
        - generic [ref=e197]:
          - button "Copy text" [ref=e198] [cursor=pointer]:
            - generic [ref=e199]: 📋
            - generic [ref=e200]: Copy text
          - button "Previous step" [disabled] [ref=e201] [cursor=pointer]: ◀
          - button "Next step" [ref=e202] [cursor=pointer]: ▶
      - generic [ref=e203]:
        - generic [ref=e204]: CONTEXT
        - generic [ref=e205]:
          - generic [ref=e206]:
            - generic [ref=e207]: ◀
            - generic [ref=e208]: no prev step
          - generic [ref=e209]:
            - generic [ref=e210]: ▶
            - generic [ref=e211]: ASSISTANT
            - generic "On it — let me scaffold a quick Rust bin" [ref=e212]
  - contentinfo [ref=e213]:
    - generic "Build a tiny PDF page-counter CLI." [ref=e214]:
      - generic [ref=e215]: "Selection: USER"
      - generic [ref=e216]: · "Build a tiny PDF page-counter CLI."
    - generic [ref=e217]: ↑↓ navigate
    - generic [ref=e218]: Enter open
    - generic [ref=e219]: ⌘R rescan
    - generic [ref=e220]: ⌘⇧D theme
    - generic [ref=e221]: ⌘B inspector
    - generic [ref=e222]: Space play
    - generic [ref=e223]: ← → step
    - generic [ref=e224]: T toggle view
    - generic [ref=e225]: / search
    - generic [ref=e226]: 5 sessions, 2 live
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
> 68  |     await expect(page.locator('.right-title')).toContainText('pdf-tools');
      |                                                ^ Error: expect(locator).toContainText(expected) failed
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
```