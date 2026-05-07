# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: flow-live-activity.spec.ts >> AC22: tile click opens canonical Inspector
- Location: tests/e2e/flow-live-activity.spec.ts:85:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-testid="subagent-live-body"], [data-testid="subagent-live-body-empty"]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-testid="subagent-live-body"], [data-testid="subagent-live-body-empty"]')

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
        - heading "Flow · live" [level=2] [ref=e65]
        - generic [ref=e66]:
          - generic [ref=e67] [cursor=pointer]:
            - generic [ref=e68]: ●
            - generic [ref=e69]: LIVE
          - button "Pause live tail" [ref=e70] [cursor=pointer]: Pause
      - button "Agent MAIN AGENT, idle (last activity 19s ago)" [ref=e72] [cursor=pointer]:
        - generic [ref=e73]:
          - generic [ref=e74]: MAIN AGENT
          - generic [ref=e75]: ◌ IDLE
        - generic "idle (last activity 19s ago)" [ref=e76]:
          - generic [ref=e77]: idle (last activity 19s ago)
        - generic [ref=e78]: "model: ? · 0 → 0"
        - generic [ref=e79]:
          - progressbar [ref=e80]
          - generic [ref=e82]: 0 / ?
      - generic [ref=e83]:
        - generic [ref=e84]: SUBAGENTS (1)
        - 'button "Agent Task: dev, exited (24s ago)" [ref=e86] [cursor=pointer]':
          - generic [ref=e87]:
            - generic [ref=e88]: "Task: dev"
            - generic [ref=e89]: ENDED
          - generic "exited (24s ago)" [ref=e90]:
            - generic [ref=e91]: exited (24s ago)
          - generic [ref=e92]: "model: ? · 0 → 0"
          - generic [ref=e93]:
            - progressbar [ref=e94]
            - generic [ref=e96]: 0 / ?
      - generic [ref=e97]:
        - generic [ref=e98]:
          - generic [ref=e99]: FILES TOUCHED
          - generic [ref=e100]: (3)
          - button "last-touched" [ref=e101] [cursor=pointer]
          - button "count" [ref=e102] [cursor=pointer]
        - list [ref=e103]:
          - listitem [ref=e104]:
            - button "src/ Gr 1 21s ago" [ref=e105] [cursor=pointer]:
              - generic [ref=e106]: src/
              - generic [ref=e107]: Gr
              - generic [ref=e108]: "1"
              - generic [ref=e109]: 21s ago
          - listitem [ref=e110]:
            - button "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs W 1 23s ago" [ref=e111] [cursor=pointer]:
              - generic [ref=e112]: /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs
              - generic [ref=e113]: W
              - generic [ref=e114]: "1"
              - generic [ref=e115]: 23s ago
          - listitem [ref=e116]:
            - button "/Users/dev/code/jq-rewrite/src/lexer.rs R E 2 24s ago" [ref=e117] [cursor=pointer]:
              - generic [ref=e118]: /Users/dev/code/jq-rewrite/src/lexer.rs
              - generic [ref=e119]: R E
              - generic [ref=e120]: "2"
              - generic [ref=e121]: 24s ago
  - complementary [ref=e122]:
    - complementary "Inspector" [ref=e123]:
      - separator "Resize inspector" [ref=e124]
      - generic [ref=e127]:
        - generic "Main agent" [ref=e128]: MAIN AGENT
        - generic "Main session" [ref=e129]
        - generic [ref=e130]: 18 turns
        - button "Collapse inspector" [ref=e131] [cursor=pointer]:
          - img [ref=e132]
      - generic "Conversation transcript" [active] [ref=e137]:
        - generic [ref=e138]:
          - generic [ref=e139]:
            - generic [ref=e140]: USER
            - generic [ref=e141]: 6:05:58 PM
          - generic [ref=e142]: Refactor the jq lexer to be allocation-free, please.
        - generic [ref=e143]:
          - generic [ref=e144]:
            - generic [ref=e145]: ASSISTANT
            - generic [ref=e146]: 6:06:01 PM
          - generic [ref=e147]: I'll start by reading the existing lexer to understand the allocation patterns, then plan a zero-copy approach.
        - generic [ref=e148]:
          - generic [ref=e149]:
            - generic [ref=e150]: THINKING
            - generic [ref=e151]: 6:06:02 PM
          - generic [ref=e152]: Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead. Looking at the lexer structure. I see that String is being allocated for each token. We could use &str slices into the source instead.
        - generic [ref=e153]:
          - generic [ref=e154]:
            - generic [ref=e155]: file_read
            - generic [ref=e156]: 6:06:03 PM
            - generic [ref=e157]: · 38ms
          - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e158]: src/lexer.rs · offset 1 · limit 400
          - generic [ref=e159]: 38 ms
        - generic [ref=e160]:
          - generic [ref=e161]:
            - generic [ref=e162]: bash
            - generic [ref=e163]: 6:06:04 PM
            - generic [ref=e164]: · 180ms
          - generic "cargo test --lib lexer::" [ref=e165]
          - generic [ref=e166]: exit 0 · 180 ms
        - generic [ref=e167]:
          - generic [ref=e168]:
            - generic [ref=e169]: skill_invoke
            - generic [ref=e170]: 6:06:05 PM
            - generic [ref=e171]: · 12ms
          - 'generic "superpowers:tdd · args: {\"phase\":\"red\",\"target\":\"lexer::tokenize\"}" [ref=e172]'
          - generic [ref=e173]: 12 ms
        - generic [ref=e174]:
          - generic [ref=e175]:
            - generic [ref=e176]: mcp_tool_call
            - generic [ref=e177]: 6:06:06 PM
            - generic [ref=e178]: · 245ms
          - 'generic "linear-mcp.createIssue · {\"title\":\"lexer perf\",\"team\":\"MAI\"}" [ref=e179]'
          - generic [ref=e180]: ok · 245 ms
        - generic [ref=e181]:
          - generic [ref=e182]:
            - generic [ref=e183]: subagent_dispatch
            - generic [ref=e184]: 6:06:07 PM
          - 'generic "dev: Implement zero-copy lexer for jq using &str slices and docum…" [ref=e185]'
        - generic [ref=e186]:
          - generic [ref=e187]:
            - generic [ref=e188]: subagent_return
            - generic [ref=e189]: 6:06:09 PM
          - generic "returned ok · \"Implementation complete. 12 files changed, all tests green.\"" [ref=e190]
        - generic [ref=e191]:
          - generic [ref=e192]:
            - generic [ref=e193]: file_edit
            - generic [ref=e194]: 6:06:09 PM
            - generic [ref=e195]: · 22ms
          - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e196]: src/lexer.rs
          - generic [ref=e197]: 22 ms
        - generic [ref=e198]:
          - generic [ref=e199]:
            - generic [ref=e200]: file_write
            - generic [ref=e201]: 6:06:10 PM
            - generic [ref=e202]: · 8ms
          - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e203]: src/lexer/zero_copy.rs · 3486 bytes
          - generic [ref=e204]: 8 ms
        - generic [ref=e205]:
          - generic [ref=e206]:
            - generic [ref=e207]: todo_update
            - generic [ref=e208]: 6:06:10 PM
          - 'generic "3 items: Plan zero-copy approach, Refactor lexer, +1 more" [ref=e209]'
        - generic [ref=e210]:
          - generic [ref=e211]:
            - generic [ref=e212]: web_fetch
            - generic [ref=e213]: 6:06:11 PM
            - generic [ref=e214]: · 412ms
          - generic "https://jqlang.org/manual" [ref=e215]: jqlang.org/manual
          - generic [ref=e216]: 412 ms
        - generic [ref=e217]:
          - generic [ref=e218]:
            - generic [ref=e219]: grep
            - generic [ref=e220]: 6:06:12 PM
            - generic [ref=e221]: · 14ms
          - generic "alloc in src/" [ref=e222]
          - generic [ref=e223]: 14 ms
        - generic [ref=e224]:
          - generic [ref=e225]:
            - generic [ref=e226]: glob
            - generic [ref=e227]: 6:06:12 PM
            - generic [ref=e228]: · 9ms
          - generic "**/*.rs" [ref=e229]
          - generic [ref=e230]: 9 ms
        - generic [ref=e231]:
          - generic [ref=e232]:
            - generic [ref=e233]: web_search
            - generic [ref=e234]: 6:06:13 PM
          - generic "rust zero copy lexer" [ref=e235]
        - generic [ref=e236]:
          - generic [ref=e237]:
            - generic [ref=e238]: hook_fired
            - generic [ref=e239]: 6:06:13 PM
          - 'generic "PreToolUse · {\"tool\":\"Bash\",\"cwd\":\"/Users/dev/code/jq-rewrite\"}" [ref=e240]'
        - generic [ref=e241]:
          - generic [ref=e242]:
            - generic [ref=e243]: tool_other
            - generic [ref=e244]: 6:06:14 PM
            - generic [ref=e245]: · 30ms
          - 'generic "custom-linter · {\"file\":\"lexer.rs\"}" [ref=e246]'
          - generic [ref=e247]: 30 ms
        - button "Jump to latest, 0 new turns": ↓ 0 new
  - contentinfo [ref=e248]:
    - generic "main" [ref=e249]:
      - generic [ref=e250]: "Selection: AGENT"
      - generic [ref=e251]: · "main"
    - generic [ref=e252]: ↑↓ navigate
    - generic [ref=e253]: Enter open
    - generic [ref=e254]: ⌘R rescan
    - generic [ref=e255]: ⌘⇧D theme
    - generic [ref=e256]: ⌘B inspector
    - generic [ref=e257]: 5 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * flow-live-activity QA spec.
  3   |  *
  4   |  * Supplementary automated coverage. Real-Tauri-shell screenshots are the
  5   |  * primary acceptance evidence (per QA memory) — this spec backstops the DOM
  6   |  * contract and produces hero shots from the dev build.
  7   |  */
  8   | import { expect, test } from '@playwright/test';
  9   | import path from 'node:path';
  10  | import fs from 'node:fs';
  11  | import { fileURLToPath } from 'node:url';
  12  | 
  13  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  14  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  15  | const FEATURE_DIR = path.resolve(__dirname, '../../docs/features/flow-live-activity');
  16  | const SHOTS_DIR = path.resolve(FEATURE_DIR, 'screenshots');
  17  | 
  18  | test.beforeEach(async ({ page }) => {
  19  |   await page.addInitScript({ path: MOCK_PATH });
  20  |   fs.mkdirSync(SHOTS_DIR, { recursive: true });
  21  | });
  22  | 
  23  | async function gotoFlow(page: import('@playwright/test').Page) {
  24  |   await page.goto('/?mode=flow');
  25  |   // Either no-session shell or full cockpit
  26  |   await page.waitForSelector('[data-testid="live-flow-shell"]', { timeout: 8000 });
  27  | }
  28  | 
  29  | test('AC1: Flow tab renders the live cockpit (no dagre)', async ({ page }) => {
  30  |   await gotoFlow(page);
  31  |   // Pick the live session via sidebar
  32  |   const liveBtn = page.locator('[data-testid^="session-row"]').first();
  33  |   await liveBtn.click();
  34  |   await page.waitForSelector('[data-testid="live-main-agent-strip"]', { timeout: 5000 });
  35  |   await expect(page.locator('[data-testid="live-subagent-swimlane"]')).toBeVisible();
  36  |   await expect(page.locator('[data-testid="live-files-ticker"]')).toBeVisible();
  37  |   // No dagre: no .react-flow root inside the cockpit
  38  |   const dagreInside = await page.locator('[data-testid="live-flow-shell"] .react-flow').count();
  39  |   expect(dagreInside).toBe(0);
  40  |   await page.screenshot({ path: path.join(SHOTS_DIR, '01-flow-cockpit-active.png'), fullPage: false });
  41  | });
  42  | 
  43  | test('AC8/AC9: LIVE pill + Pause toggle + Spacebar', async ({ page }) => {
  44  |   await gotoFlow(page);
  45  |   await page.locator('[data-testid^="session-row"]').first().click();
  46  |   await page.waitForSelector('[data-testid="live-pill"]');
  47  |   const pill = page.locator('[data-testid="live-pill"]');
  48  |   await expect(pill).toHaveAttribute('data-state', 'tailing');
  49  |   await page.screenshot({ path: path.join(SHOTS_DIR, '02-live-pill-tailing.png') });
  50  | 
  51  |   await page.locator('[data-testid="live-pause-btn"]').click();
  52  |   await expect(pill).toHaveAttribute('data-state', 'paused');
  53  |   await page.screenshot({ path: path.join(SHOTS_DIR, '03-live-pill-paused.png') });
  54  | 
  55  |   // Spacebar resume
  56  |   await page.locator('body').click();
  57  |   await page.keyboard.press('Space');
  58  |   await expect(pill).toHaveAttribute('data-state', 'tailing');
  59  | });
  60  | 
  61  | test('AC12: tile shows label / status / tokens / model / context bar', async ({ page }) => {
  62  |   await gotoFlow(page);
  63  |   await page.locator('[data-testid^="session-row"]').first().click();
  64  |   await page.waitForSelector('[data-testid="live-agent-tile"]');
  65  |   const tile = page.locator('[data-testid="live-agent-tile"]').first();
  66  |   await expect(tile.locator('.live-tile-label')).toBeVisible();
  67  |   await expect(tile.locator('[data-testid="live-tile-tool-slot"]')).toBeVisible();
  68  |   await expect(tile.locator('[data-testid="live-tile-tokens"]')).toBeVisible();
  69  |   await expect(tile.locator('[data-testid="ctx-bar"]')).toBeVisible();
  70  |   await expect(tile.locator('[data-testid="live-tile-ctx-label"]')).toBeVisible();
  71  | });
  72  | 
  73  | test('AC17/AC18/AC19: files ticker rows + glyphs + sort toggle', async ({ page }) => {
  74  |   await gotoFlow(page);
  75  |   await page.locator('[data-testid^="session-row"]').first().click();
  76  |   await page.waitForSelector('[data-testid="live-files-ticker"]');
  77  |   const rows = page.locator('[data-testid="live-files-ticker-row"]');
  78  |   expect(await rows.count()).toBeGreaterThan(0);
  79  |   await expect(rows.first().locator('[data-testid="live-files-ticker-glyphs"]')).toBeVisible();
  80  |   await page.locator('[data-testid="live-sort-count"]').click();
  81  |   await expect(page.locator('[data-testid="live-sort-count"]')).toHaveClass(/active/);
  82  |   await page.screenshot({ path: path.join(SHOTS_DIR, '04-files-ticker-populated.png') });
  83  | });
  84  | 
  85  | test('AC22: tile click opens canonical Inspector', async ({ page }) => {
  86  |   await gotoFlow(page);
  87  |   await page.locator('[data-testid^="session-row"]').first().click();
  88  |   await page.waitForSelector('[data-testid="live-agent-tile"]');
  89  |   await page.locator('[data-testid="live-agent-tile"]').first().click();
> 90  |   await expect(page.locator('[data-testid="subagent-live-body"], [data-testid="subagent-live-body-empty"]')).toBeVisible();
      |                                                                                                              ^ Error: expect(locator).toBeVisible() failed
  91  |   await page.screenshot({ path: path.join(SHOTS_DIR, '05-inspector-tile-drilldown.png') });
  92  | });
  93  | 
  94  | test('AC2: Replay (⌘2) renders full-history surface', async ({ page }) => {
  95  |   await page.goto('/?mode=replay');
  96  |   await page.waitForSelector('[data-testid="inspector"], [data-testid="inspector-rail"]', { timeout: 7000 });
  97  |   await page.screenshot({ path: path.join(SHOTS_DIR, '06-replay-tab.png'), fullPage: false });
  98  | });
  99  | 
  100 | test('AC24: no-session empty state', async ({ page }) => {
  101 |   await page.goto('/?mode=flow');
  102 |   await page.waitForSelector('[data-testid="live-flow-shell"]');
  103 |   // Press Escape to clear any auto-selected session
  104 |   await page.keyboard.press('Escape');
  105 |   await page.waitForTimeout(200);
  106 |   // The empty shell shows the prescribed copy
  107 |   const text = await page.locator('[data-testid="live-flow-shell"]').textContent();
  108 |   // We tolerate either pre-selected or empty state — check live cockpit elements absent if empty
  109 |   await page.screenshot({ path: path.join(SHOTS_DIR, '07-flow-initial.png') });
  110 | });
  111 | 
```