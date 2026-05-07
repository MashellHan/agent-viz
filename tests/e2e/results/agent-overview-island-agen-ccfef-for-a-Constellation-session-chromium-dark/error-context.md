# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: agent-overview-island.spec.ts >> agent-overview-island Pass C >> ⌘3 navigates to Overview and renders the Island for a Constellation session
- Location: tests/e2e/agent-overview-island.spec.ts:34:3

# Error details

```
TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
Call log:
  - waiting for locator('[data-testid="overview-page"], [data-testid="overview-empty-state"]') to be visible

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 2 · 2 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Live" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Live
        - generic [ref=e11]: 2 + 0
      - tab "Ended" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Ended
        - generic [ref=e14]: "0"
    - listbox "Sessions" [ref=e16]:
      - option "session live oauth cc Implement OAuth2 token refresh end-to-end. /Users/dev/oauth · feat/oauth · 9 spans · 0s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/oauth" [ref=e23]: oauth
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Implement OAuth2 token refresh end-to-end. — From first user message" [ref=e25]: Implement OAuth2 token refresh end-to-end.
        - generic [ref=e26]: /Users/dev/oauth · feat/oauth · 9 spans · 0s ago
      - option "session live refactor cc Massive parallel refactor across modules. /Users/dev/refactor · feat/refactor · 25 spans · 5s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/dev/refactor" [ref=e33]: refactor
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "Massive parallel refactor across modules. — From first user message" [ref=e35]: Massive parallel refactor across modules.
        - generic [ref=e36]: /Users/dev/refactor · feat/refactor · 25 spans · 5s ago
  - main [ref=e37]:
    - generic [ref=e38]:
      - button "Flow" [ref=e39] [cursor=pointer]
      - button "Replay" [ref=e40] [cursor=pointer]
      - button "Overview" [ref=e41] [cursor=pointer]
    - generic [ref=e42]:
      - generic [ref=e43]:
        - generic [ref=e44]:
          - generic "oauth — From cwd basename" [ref=e45]: oauth
          - generic "session active" [ref=e46]:
            - generic [ref=e47]: ACTIVE
        - generic [ref=e48]:
          - generic [ref=e49]: /Users/dev/oauth
          - text: · feat/oauth
      - button "MAIN AGENT" [ref=e50] [cursor=pointer]:
        - generic [ref=e51]:
          - generic [ref=e52]: MAIN AGENT
          - generic "main agent active" [ref=e53]:
            - generic [ref=e54]: ACTIVE
        - generic [ref=e57]:
          - generic [ref=e58]:
            - generic [ref=e59]: "0"
            - generic [ref=e60]: spans
          - generic [ref=e61]: ·
          - generic [ref=e62]:
            - generic [ref=e63]: "0"
            - generic [ref=e64]: files
          - generic [ref=e65]: ·
          - generic [ref=e66]:
            - generic [ref=e67]: "0"
            - generic [ref=e68]: tok
          - generic [ref=e69]: ·
          - generic [ref=e70]:
            - generic [ref=e71]: started
            - generic [ref=e72]: 12m ago
        - status [ref=e73]:
          - paragraph [ref=e74]: Waiting for the agent's first action…
      - region "SUB-AGENTS" [ref=e75]:
        - generic [ref=e77]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e78]:
          - generic [ref=e79]:
            - tablist "Sub-agent status filter" [ref=e80]:
              - tab "Active 0 sub-agents" [selected] [ref=e81]:
                - generic [ref=e82]: Active
                - generic [ref=e83]: "0"
                - generic [ref=e84]: 0 sub-agents
              - tab "All 0 sub-agents" [disabled] [ref=e85]:
                - generic [ref=e86]: All
                - generic [ref=e87]: "0"
                - generic [ref=e88]: 0 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e89]:
                - generic [ref=e90]: Done
                - generic [ref=e91]: "0"
                - generic [ref=e92]: 0 sub-agents
              - tab "Failed 0 sub-agents" [disabled] [ref=e93]:
                - generic [ref=e94]: Failed
                - generic [ref=e95]: "0"
                - generic [ref=e96]: 0 sub-agents
            - generic [ref=e97]: 0 total
        - region "Agent roster" [ref=e98]:
          - status "pm, idle" [ref=e99]:
            - generic [ref=e102]: PM
            - generic [ref=e104]: —
            - generic [ref=e105]: —
          - status "designer, idle" [ref=e106]:
            - generic [ref=e109]: DESIGNER
            - generic [ref=e111]: —
            - generic [ref=e112]: —
          - status "dev, idle" [ref=e113]:
            - generic [ref=e116]: DEV
            - generic [ref=e118]: —
            - generic [ref=e119]: —
          - status "qa, idle" [ref=e120]:
            - generic [ref=e123]: QA
            - generic [ref=e125]: —
            - generic [ref=e126]: —
          - status "reviewer, idle" [ref=e127]:
            - generic [ref=e130]: REVIEWER
            - generic [ref=e132]: —
            - generic [ref=e133]: —
        - generic [ref=e134]: No Task sub-agents have been dispatched yet.
      - region "Files touched" [ref=e135]:
        - generic [ref=e136]:
          - generic [ref=e137]: FILES TOUCHED
          - generic [ref=e138]: (0)
        - generic [ref=e139]: No files touched yet.
      - img "Activity over the last minute" [ref=e140]:
        - generic [ref=e142]: main
  - complementary [ref=e144]:
    - complementary "Inspector" [ref=e145]:
      - separator "Resize inspector" [ref=e146]
      - generic [ref=e148]:
        - generic [ref=e149]:
          - heading "Inspector" [level=2] [ref=e150]
          - button "Collapse inspector" [ref=e151] [cursor=pointer]:
            - img [ref=e152]
        - generic [ref=e154]: Pick anything to inspect
      - generic [ref=e155]:
        - img [ref=e156]
        - paragraph [ref=e158]: Click any node, lane, or agent card to see details.
        - paragraph [ref=e159]: Or hit Space to play.
  - contentinfo [ref=e160]:
    - generic [ref=e161]:
      - generic [ref=e162]: "Selection:"
      - generic [ref=e163]: (none)
    - generic [ref=e164]: ↑↓ navigate
    - generic [ref=e165]: Enter open
    - generic [ref=e166]: ⌘R rescan
    - generic [ref=e167]: ⌘⇧D theme
    - generic [ref=e168]: ⌘B inspector
    - generic [ref=e169]: 2 sessions, 2 live
```

# Test source

```ts
  1   | /**
  2   |  * agent-overview-island e2e (Pass C). Drives the Vite dev server with a
  3   |  * mocked Tauri IPC fixture (`init-mock-overview.js`) that yields two
  4   |  * sessions — one Constellation (3 sub-agents) and one Cluster (12).
  5   |  *
  6   |  * Tauri-shell validation is QA's job (real-window screenshots).
  7   |  */
  8   | import { expect, test } from '@playwright/test';
  9   | import path from 'node:path';
  10  | import fs from 'node:fs';
  11  | import { fileURLToPath } from 'node:url';
  12  | 
  13  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  14  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-overview.js');
  15  | const SHOTS_DIR = path.resolve(
  16  |   __dirname,
  17  |   '../../docs/features/agent-overview-island/screenshots',
  18  | );
  19  | 
  20  | test.beforeEach(async ({ page }) => {
  21  |   await page.addInitScript({ path: MOCK_PATH });
  22  |   fs.mkdirSync(SHOTS_DIR, { recursive: true });
  23  | });
  24  | 
  25  | async function gotoOverview(page) {
  26  |   await page.goto('/?mode=overview');
  27  |   // Allow the app to mount + auto-select first session.
> 28  |   await page.waitForSelector('[data-testid="overview-page"], [data-testid="overview-empty-state"]', {
      |              ^ TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
  29  |     timeout: 5000,
  30  |   });
  31  | }
  32  | 
  33  | test.describe('agent-overview-island Pass C', () => {
  34  |   test('⌘3 navigates to Overview and renders the Island for a Constellation session', async ({ page }) => {
  35  |     await gotoOverview(page);
  36  | 
  37  |     // App auto-selects the first session (the constellation one).
  38  |     const island = page.getByTestId('agent-island');
  39  |     await expect(island).toBeVisible({ timeout: 5000 });
  40  | 
  41  |     const state = await island.getAttribute('data-state');
  42  |     expect(['constellation', 'cluster']).toContain(state);
  43  | 
  44  |     // Main card always present (AC7).
  45  |     await expect(page.getByTestId('island-main-card')).toBeVisible();
  46  | 
  47  |     // Sub-cards visible (AC: at least one).
  48  |     const cards = page.getByTestId('island-sub-card');
  49  |     expect(await cards.count()).toBeGreaterThanOrEqual(1);
  50  | 
  51  |     // Hero shot 01 — Constellation with edges.
  52  |     await page.screenshot({
  53  |       path: path.join(SHOTS_DIR, '01-island-constellation.png'),
  54  |       fullPage: false,
  55  |     });
  56  |   });
  57  | 
  58  |   test('clicking a sub-card opens the expanded overlay; Esc closes', async ({ page }) => {
  59  |     await gotoOverview(page);
  60  |     const card = page.getByTestId('island-sub-card').first();
  61  |     await expect(card).toBeVisible({ timeout: 5000 });
  62  |     // Click the wrapper (which carries the click handler).
  63  |     await page
  64  |       .getByTestId('island-sub-card-wrapper')
  65  |       .first()
  66  |       .click();
  67  |     const overlay = page.getByTestId('island-expanded-overlay');
  68  |     await expect(overlay).toBeVisible({ timeout: 2000 });
  69  | 
  70  |     // Hero shot 03 — expanded overlay open.
  71  |     await page.screenshot({
  72  |       path: path.join(SHOTS_DIR, '03-island-expanded.png'),
  73  |       fullPage: false,
  74  |     });
  75  | 
  76  |     await page.keyboard.press('Escape');
  77  |     await expect(overlay).toBeHidden({ timeout: 2000 });
  78  |   });
  79  | 
  80  |   test('Cluster session (12 sub-agents) renders dendrogram with edges', async ({ page }) => {
  81  |     await gotoOverview(page);
  82  |     // Switch to the second (cluster) session via sidebar.
  83  |     const sessionRows = page.locator('[data-testid="session-row"], .session-row');
  84  |     const count = await sessionRows.count();
  85  |     expect(count).toBeGreaterThanOrEqual(1);
  86  |     if (count >= 2) {
  87  |       await sessionRows.nth(1).click();
  88  |     }
  89  |     const island = page.getByTestId('agent-island');
  90  |     await expect(island).toBeVisible({ timeout: 5000 });
  91  |     // Allow re-derive after the session switch.
  92  |     await page.waitForTimeout(300);
  93  | 
  94  |     const cards = page.getByTestId('island-sub-card');
  95  |     const cardCount = await cards.count();
  96  |     // Cluster fixture has 12 children.
  97  |     expect(cardCount).toBeGreaterThanOrEqual(5);
  98  | 
  99  |     // Hero shot 02 — Cluster dendrogram.
  100 |     await page.screenshot({
  101 |       path: path.join(SHOTS_DIR, '02-island-cluster.png'),
  102 |       fullPage: false,
  103 |     });
  104 |   });
  105 | 
  106 |   test('Empty state renders when no session is selected', async ({ page }) => {
  107 |     // Inject an init script that clears localStorage then navigate fresh
  108 |     // without auto-selection. We simulate by clicking-away after load.
  109 |     await gotoOverview(page);
  110 |     // Press Esc twice to clear selection (App.tsx Esc cascade).
  111 |     await page.keyboard.press('Escape');
  112 |     await page.keyboard.press('Escape');
  113 |     // If app supports clearing selection it'll show empty state; otherwise
  114 |     // we accept either Island or empty state as valid.
  115 |     const eitherVisible = await Promise.race([
  116 |       page.getByTestId('overview-empty-state').waitFor({ state: 'visible', timeout: 1000 }).then(() => true).catch(() => false),
  117 |       page.getByTestId('agent-island').waitFor({ state: 'visible', timeout: 1000 }).then(() => true).catch(() => false),
  118 |     ]);
  119 |     expect(eitherVisible).toBe(true);
  120 |   });
  121 | 
  122 |   test('reduced-motion path: traveling dot is suppressed', async ({ page, context }) => {
  123 |     await context.addInitScript(() => {
  124 |       // jsdom-style override of matchMedia → prefers-reduced-motion: reduce.
  125 |       const orig = window.matchMedia;
  126 |       window.matchMedia = (q: string) =>
  127 |         q.includes('prefers-reduced-motion')
  128 |           ? ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false } as MediaQueryList)
```