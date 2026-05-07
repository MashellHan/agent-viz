# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-foundation.spec.ts >> session-foundation: clicking a session populates the right pane >> clicking the partial-parse session reveals the banner + unknown rows
- Location: tests/e2e/session-foundation.spec.ts:72:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('.partial-parse-banner')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('.partial-parse-banner')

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
        - option "session idle pdf-tools cc Build a tiny PDF page-counter CLI. /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago" [ref=e38] [cursor=pointer]:
          - generic [ref=e39]:
            - generic "session idle" [ref=e40]:
              - generic [ref=e42]: IDLE
            - generic "/Users/dev/scratch/pdf-tools" [ref=e43]: pdf-tools
            - 'generic "source: claude-code" [ref=e44]': cc
          - generic "Build a tiny PDF page-counter CLI. — From first user message" [ref=e45]: Build a tiny PDF page-counter CLI.
          - generic [ref=e46]: /Users/dev/scratch/pdf-tools · trunk · 4 spans · 12m ago
      - option "session idle legacy-app cc ⚠ Look at this file. /Users/dev/work/legacy-app · 3 spans · 25m ago" [active] [selected] [ref=e48] [cursor=pointer]:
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
          - generic "Look at this file. — From first user message" [ref=e66]: Look at this file.
          - generic "session idle" [ref=e67]:
            - generic [ref=e68]: IDLE
        - generic [ref=e70]: /Users/dev/work/legacy-app
      - button "MAIN AGENT" [ref=e71] [cursor=pointer]:
        - generic [ref=e72]:
          - generic [ref=e73]: MAIN AGENT
          - generic "main agent idle" [ref=e74]:
            - generic [ref=e75]: IDLE
        - generic [ref=e78]:
          - generic [ref=e79]:
            - generic [ref=e80]: "3"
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
            - generic [ref=e93]: 30m ago
        - 'status "Now: USER, Look at this file., 25m ago" [ref=e94]':
          - generic [ref=e95]:
            - img [ref=e96]
            - generic [ref=e99]: USER
            - generic [ref=e100]: 25m ago
          - paragraph [ref=e101]: Look at this file.
      - region "SUB-AGENTS" [ref=e102]:
        - generic [ref=e104]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e105]:
          - generic [ref=e106]:
            - tablist "Sub-agent status filter" [ref=e107]:
              - tab "Active 0 sub-agents" [selected] [ref=e108]:
                - generic [ref=e109]: Active
                - generic [ref=e110]: "0"
                - generic [ref=e111]: 0 sub-agents
              - tab "All 0 sub-agents" [disabled] [ref=e112]:
                - generic [ref=e113]: All
                - generic [ref=e114]: "0"
                - generic [ref=e115]: 0 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e116]:
                - generic [ref=e117]: Done
                - generic [ref=e118]: "0"
                - generic [ref=e119]: 0 sub-agents
              - tab "Failed 0 sub-agents" [disabled] [ref=e120]:
                - generic [ref=e121]: Failed
                - generic [ref=e122]: "0"
                - generic [ref=e123]: 0 sub-agents
            - generic [ref=e124]: 0 total
        - region "Agent roster" [ref=e125]:
          - status "pm, idle" [ref=e126]:
            - generic [ref=e129]: PM
            - generic [ref=e131]: —
            - generic [ref=e132]: —
          - status "designer, idle" [ref=e133]:
            - generic [ref=e136]: DESIGNER
            - generic [ref=e138]: —
            - generic [ref=e139]: —
          - status "dev, idle" [ref=e140]:
            - generic [ref=e143]: DEV
            - generic [ref=e145]: —
            - generic [ref=e146]: —
          - status "qa, idle" [ref=e147]:
            - generic [ref=e150]: QA
            - generic [ref=e152]: —
            - generic [ref=e153]: —
          - status "reviewer, idle" [ref=e154]:
            - generic [ref=e157]: REVIEWER
            - generic [ref=e159]: —
            - generic [ref=e160]: —
        - generic [ref=e161]: No Task sub-agents have been dispatched yet.
      - region "Files touched" [ref=e162]:
        - generic [ref=e163]:
          - generic [ref=e164]: FILES TOUCHED
          - generic [ref=e165]: (0)
        - generic [ref=e166]: No files touched yet.
      - img "Activity over the last minute" [ref=e167]:
        - generic [ref=e169]: main
  - complementary [ref=e171]:
    - complementary "Inspector" [ref=e172]:
      - separator "Resize inspector" [ref=e173]
      - generic [ref=e175]:
        - generic [ref=e176]:
          - heading "Inspector" [level=2] [ref=e177]
          - navigation "Breadcrumb" [ref=e178]:
            - generic [ref=e179]: legacy-app
          - button "Collapse inspector" [ref=e180] [cursor=pointer]:
            - img [ref=e181]
        - generic [ref=e183]: Auto-following · step 1
      - generic [ref=e184]:
        - generic [ref=e185]:
          - img [ref=e186]
          - generic [ref=e189]: USER
          - generic [ref=e190]: step 1 / 3
          - generic [ref=e191]: +0:00
        - generic "Look at this file." [ref=e192]
        - generic [ref=e193]: 5:56:25 PM · +00:00
      - generic [ref=e195]: Look at this file.
      - generic [ref=e196]:
        - generic [ref=e197]: ACTIONS
        - generic [ref=e198]:
          - button "Copy text" [ref=e199] [cursor=pointer]:
            - generic [ref=e200]: 📋
            - generic [ref=e201]: Copy text
          - button "Previous step" [disabled] [ref=e202] [cursor=pointer]: ◀
          - button "Next step" [ref=e203] [cursor=pointer]: ▶
      - generic [ref=e204]:
        - generic [ref=e205]: CONTEXT
        - generic [ref=e206]:
          - generic [ref=e207]:
            - generic [ref=e208]: ◀
            - generic [ref=e209]: no prev step
          - generic [ref=e210]:
            - generic [ref=e211]: ▶
            - generic [ref=e212]: UNKNOWN
            - generic "v3-msg" [ref=e213]
  - contentinfo [ref=e214]:
    - generic "Look at this file." [ref=e215]:
      - generic [ref=e216]: "Selection: USER"
      - generic [ref=e217]: · "Look at this file."
    - generic [ref=e218]: ↑↓ navigate
    - generic [ref=e219]: Enter open
    - generic [ref=e220]: ⌘R rescan
    - generic [ref=e221]: ⌘⇧D theme
    - generic [ref=e222]: ⌘B inspector
    - generic [ref=e223]: Space play
    - generic [ref=e224]: ← → step
    - generic [ref=e225]: T toggle view
    - generic [ref=e226]: / search
    - generic [ref=e227]: 5 sessions, 2 live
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
> 75  |     await expect(page.locator('.partial-parse-banner')).toBeVisible();
      |                                                         ^ Error: expect(locator).toBeVisible() failed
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
  169 | 
  170 |     await page.screenshot({
  171 |       path: path.join(SHOTS_DIR, '01-populated-list-and-rich-spans.png'),
  172 |     });
  173 | 
  174 |     const rightPane = page.locator('.right-pane');
  175 |     await rightPane.screenshot({
```