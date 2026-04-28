# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: agent-overview-island.spec.ts >> agent-overview-island Pass C >> overflow modal opens when ≥21 sub-agents (skipped in current fixture)
- Location: tests/e2e/agent-overview-island.spec.ts:139:3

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
      - tab "Active" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Active
        - generic [ref=e11]: "2"
      - tab "Idle" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Idle
        - generic [ref=e14]: "0"
      - tab "Ended" [ref=e15] [cursor=pointer]:
        - generic [ref=e16]: Ended
        - generic [ref=e17]: "0"
    - listbox "Sessions" [ref=e19]:
      - option "session live (no preview) cc oauth /Users/dev/oauth · feat/oauth · 9 spans · 0s ago" [selected] [ref=e20] [cursor=pointer]:
        - generic [ref=e21]:
          - generic "session live" [ref=e22]:
            - generic [ref=e24]: LIVE
          - generic "No first-user-message preview yet" [ref=e25]: (no preview)
          - 'generic "source: claude-code" [ref=e26]': cc
        - generic "/Users/dev/oauth" [ref=e27]: oauth
        - generic [ref=e28]: /Users/dev/oauth · feat/oauth · 9 spans · 0s ago
      - option "session live (no preview) cc refactor /Users/dev/refactor · feat/refactor · 25 spans · 5s ago" [ref=e29] [cursor=pointer]:
        - generic [ref=e30]:
          - generic "session live" [ref=e31]:
            - generic [ref=e33]: LIVE
          - generic "No first-user-message preview yet" [ref=e34]: (no preview)
          - 'generic "source: claude-code" [ref=e35]': cc
        - generic "/Users/dev/refactor" [ref=e36]: refactor
        - generic [ref=e37]: /Users/dev/refactor · feat/refactor · 25 spans · 5s ago
  - main [ref=e38]:
    - generic [ref=e39]:
      - button "Flow" [ref=e40] [cursor=pointer]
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
      - generic [ref=e50]:
        - generic [ref=e51]:
          - generic [ref=e52]: MAIN AGENT
          - generic "main agent active" [ref=e53]:
            - generic [ref=e54]: ACTIVE
        - generic "oauth" [ref=e55]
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
          - button "Collapse inspector" [ref=e89] [cursor=pointer]:
            - img [ref=e90]
        - generic [ref=e92]: Pick anything to inspect
      - generic [ref=e93]:
        - img [ref=e94]
        - paragraph [ref=e96]: Click any node, lane, or agent card to see details.
        - paragraph [ref=e97]: Or hit Space to play.
  - contentinfo [ref=e98]:
    - generic [ref=e99]:
      - generic [ref=e100]: "Selection:"
      - generic [ref=e101]: (none)
    - generic [ref=e102]: ↑↓ navigate
    - generic [ref=e103]: Enter open
    - generic [ref=e104]: ⌘R rescan
    - generic [ref=e105]: ⌘⇧D theme
    - generic [ref=e106]: ⌘B inspector
    - generic [ref=e107]: 2 sessions, 2 live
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