# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sidebar-title-project.iter2.spec.ts >> iter-2 Bug-X2: title↔project collision suppressed >> clicking a placeholder row upgrades its title to first-user-message
- Location: tests/e2e/sidebar-title-project.iter2.spec.ts:98:3

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByTestId('session-row').nth(1).getByTestId('session-row-title')
Expected: "(no preview)"
Received: "Refactor the sidebar selectors module."
Timeout:  5000ms

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for getByTestId('session-row').nth(1).getByTestId('session-row-title')
    9 × locator resolved to <div data-testid="session-row-title" data-title-source="user-message" class="session-row-line2 t-project" title="Refactor the sidebar selectors module. — From first user message">Refactor the sidebar selectors module.</div>
      - unexpected value "Refactor the sidebar selectors module."

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 6 · 6 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Live" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Live
        - generic [ref=e11]: 6 + 0
      - tab "Ended" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Ended
        - generic [ref=e14]: "0"
    - listbox "Sessions" [ref=e16]:
      - option "session live agent-viz cc Implement OAuth2 token refresh end-to-end. /Users/mengxiongha…orkspace/agent-viz · main · 47 spans · 8s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e23]: agent-viz
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Implement OAuth2 token refresh end-to-end. — From first user message" [ref=e25]: Implement OAuth2 token refresh end-to-end.
        - generic [ref=e26]: /Users/mengxiongha…orkspace/agent-viz · main · 47 spans · 8s ago
      - option "session live agent-viz cc Refactor the sidebar selectors module. /Users/mengxiongha…orkspace/agent-viz · feat/sidebar-title · 12 spans · 10s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e33]: agent-viz
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "Refactor the sidebar selectors module. — From first user message" [ref=e35]: Refactor the sidebar selectors module.
        - generic [ref=e36]: /Users/mengxiongha…orkspace/agent-viz · feat/sidebar-title · 12 spans · 10s ago
      - option "session live agent-viz cc Optimize the swimlane virtualizer for 5,000-span sessions. /Users/mengxiongha…orkspace/agent-viz · main · 88 spans · 13s ago" [ref=e38] [cursor=pointer]:
        - generic [ref=e39]:
          - generic "session live" [ref=e40]:
            - generic [ref=e42]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e43]: agent-viz
          - 'generic "source: claude-code" [ref=e44]': cc
        - generic "Optimize the swimlane virtualizer for 5,000-span sessions. — From first user message" [ref=e45]: Optimize the swimlane virtualizer for 5,000-span sessions.
        - generic [ref=e46]: /Users/mengxiongha…orkspace/agent-viz · main · 88 spans · 13s ago
      - option "session live agent-viz/src cc Audit selector files under src for dead code. /Users/mengxiongha…pace/agent-viz/src · feat/selectors · 18 spans · 17s ago" [ref=e48] [cursor=pointer]:
        - generic [ref=e49]:
          - generic "session live" [ref=e50]:
            - generic [ref=e52]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz/src" [ref=e53]: agent-viz/src
          - 'generic "source: claude-code" [ref=e54]': cc
        - generic "Audit selector files under src for dead code. — From first user message" [ref=e55]: Audit selector files under src for dead code.
        - generic [ref=e56]: /Users/mengxiongha…pace/agent-viz/src · feat/selectors · 18 spans · 17s ago
      - option "session live Private cc Outline the Private vault redesign. /Users/mengxionghan/workspace/Private · main · 6 spans · 23s ago" [ref=e58] [cursor=pointer]:
        - generic [ref=e59]:
          - generic "session live" [ref=e60]:
            - generic [ref=e62]: LIVE
          - generic "/Users/mengxionghan/workspace/Private" [ref=e63]: Private
          - 'generic "source: claude-code" [ref=e64]': cc
        - generic "Outline the Private vault redesign. — From first user message" [ref=e65]: Outline the Private vault redesign.
        - generic [ref=e66]: /Users/mengxionghan/workspace/Private · main · 6 spans · 23s ago
      - option "session live (no project) cc Run an experiment without saving anything to disk. (no cwd) · 3 spans · 10s ago" [ref=e68] [cursor=pointer]:
        - generic [ref=e69]:
          - generic "session live" [ref=e70]:
            - generic [ref=e72]: LIVE
          - generic "No cwd recorded" [ref=e73]: (no project)
          - 'generic "source: claude-code" [ref=e74]': cc
        - generic "Run an experiment without saving anything to disk. — From first user message" [ref=e75]: Run an experiment without saving anything to disk.
        - generic [ref=e76]: (no cwd) · 3 spans · 10s ago
  - main [ref=e77]:
    - generic [ref=e78]:
      - button "Flow" [ref=e79] [cursor=pointer]
      - button "Replay" [ref=e80] [cursor=pointer]
      - button "Overview" [ref=e81] [cursor=pointer]
    - generic [ref=e82]:
      - generic [ref=e83]:
        - generic [ref=e84]:
          - generic "Implement OAuth2 token refresh end-to-end. — From first user message" [ref=e85]: Implement OAuth2 token refresh end-to-end.
          - generic "session active" [ref=e86]:
            - generic [ref=e87]: ACTIVE
        - generic [ref=e88]:
          - generic [ref=e89]: /Users/mengxionghan/workspace/agent-viz
          - text: · main
      - button "MAIN AGENT" [ref=e90] [cursor=pointer]:
        - generic [ref=e91]:
          - generic [ref=e92]: MAIN AGENT
          - generic "main agent active" [ref=e93]:
            - generic [ref=e94]: ACTIVE
        - generic [ref=e97]:
          - generic [ref=e98]:
            - generic [ref=e99]: "1"
            - generic [ref=e100]: spans
          - generic [ref=e101]: ·
          - generic [ref=e102]:
            - generic [ref=e103]: "0"
            - generic [ref=e104]: files
          - generic [ref=e105]: ·
          - generic [ref=e106]:
            - generic [ref=e107]: "0"
            - generic [ref=e108]: tok
          - generic [ref=e109]: ·
          - generic [ref=e110]:
            - generic [ref=e111]: started
            - generic [ref=e112]: 5m ago
        - 'status "Now: USER, Implement OAuth2 token refresh end-to-end., 5m ago" [ref=e113]':
          - generic [ref=e114]:
            - img [ref=e115]
            - generic [ref=e118]: USER
            - generic [ref=e119]: 5m ago
          - paragraph [ref=e120]: Implement OAuth2 token refresh end-to-end.
      - region "SUB-AGENTS" [ref=e121]:
        - generic [ref=e123]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e124]:
          - generic [ref=e125]:
            - tablist "Sub-agent status filter" [ref=e126]:
              - tab "Active 0 sub-agents" [selected] [ref=e127]:
                - generic [ref=e128]: Active
                - generic [ref=e129]: "0"
                - generic [ref=e130]: 0 sub-agents
              - tab "All 0 sub-agents" [disabled] [ref=e131]:
                - generic [ref=e132]: All
                - generic [ref=e133]: "0"
                - generic [ref=e134]: 0 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e135]:
                - generic [ref=e136]: Done
                - generic [ref=e137]: "0"
                - generic [ref=e138]: 0 sub-agents
              - tab "Failed 0 sub-agents" [disabled] [ref=e139]:
                - generic [ref=e140]: Failed
                - generic [ref=e141]: "0"
                - generic [ref=e142]: 0 sub-agents
            - generic [ref=e143]: 0 total
        - region "Agent roster" [ref=e144]:
          - status "pm, idle" [ref=e145]:
            - generic [ref=e148]: PM
            - generic [ref=e150]: —
            - generic [ref=e151]: —
          - status "designer, idle" [ref=e152]:
            - generic [ref=e155]: DESIGNER
            - generic [ref=e157]: —
            - generic [ref=e158]: —
          - status "dev, idle" [ref=e159]:
            - generic [ref=e162]: DEV
            - generic [ref=e164]: —
            - generic [ref=e165]: —
          - status "qa, idle" [ref=e166]:
            - generic [ref=e169]: QA
            - generic [ref=e171]: —
            - generic [ref=e172]: —
          - status "reviewer, idle" [ref=e173]:
            - generic [ref=e176]: REVIEWER
            - generic [ref=e178]: —
            - generic [ref=e179]: —
        - generic [ref=e180]: No Task sub-agents have been dispatched yet.
      - region "Files touched" [ref=e181]:
        - generic [ref=e182]:
          - generic [ref=e183]: FILES TOUCHED
          - generic [ref=e184]: (0)
        - generic [ref=e185]: No files touched yet.
      - img "Activity over the last minute" [ref=e186]:
        - generic [ref=e188]: main
  - complementary [ref=e190]:
    - complementary "Inspector" [ref=e191]:
      - separator "Resize inspector" [ref=e192]
      - generic [ref=e194]:
        - generic [ref=e195]:
          - heading "Inspector" [level=2] [ref=e196]
          - navigation "Breadcrumb" [ref=e197]:
            - generic [ref=e198]: agent-viz
          - button "Collapse inspector" [ref=e199] [cursor=pointer]:
            - img [ref=e200]
        - generic [ref=e202]: Auto-following · step 1
      - generic [ref=e203]:
        - generic [ref=e204]:
          - img [ref=e205]
          - generic [ref=e208]: USER
          - generic [ref=e209]: step 1 / 1
          - generic [ref=e210]: +0:00
        - generic "Implement OAuth2 token refresh end-to-end." [ref=e211]
        - generic [ref=e212]: 5:03:18 PM · +00:00
      - generic [ref=e214]: Implement OAuth2 token refresh end-to-end.
      - generic [ref=e215]:
        - generic [ref=e216]: ACTIONS
        - generic [ref=e217]:
          - button "Copy text" [ref=e218] [cursor=pointer]:
            - generic [ref=e219]: 📋
            - generic [ref=e220]: Copy text
          - button "Previous step" [disabled] [ref=e221] [cursor=pointer]: ◀
          - button "Next step" [disabled] [ref=e222] [cursor=pointer]: ▶
      - generic [ref=e223]:
        - generic [ref=e224]: CONTEXT
        - generic [ref=e225]:
          - generic [ref=e226]:
            - generic [ref=e227]: ◀
            - generic [ref=e228]: no prev step
          - generic [ref=e229]:
            - generic [ref=e230]: ▶
            - generic [ref=e231]: no next step
  - contentinfo [ref=e232]:
    - generic "Implement OAuth2 token refresh end-to-end." [ref=e233]:
      - generic [ref=e234]: "Selection: USER"
      - generic [ref=e235]: · "Implement OAuth2 token refresh end-to-end."
    - generic [ref=e236]: ↑↓ navigate
    - generic [ref=e237]: Enter open
    - generic [ref=e238]: ⌘R rescan
    - generic [ref=e239]: ⌘⇧D theme
    - generic [ref=e240]: ⌘B inspector
    - generic [ref=e241]: Space play
    - generic [ref=e242]: ← → step
    - generic [ref=e243]: T toggle view
    - generic [ref=e244]: / search
    - generic [ref=e245]: 6 sessions, 6 live
```

# Test source

```ts
  4   | import { fileURLToPath } from 'node:url';
  5   | 
  6   | /**
  7   |  * sidebar-title-project iter-2 e2e — Bug-X2 fix verification.
  8   |  * Title↔project collision suppressed; AC-23 regression smoke; iter-2 reshoots.
  9   |  *
  10  |  * Note on auto-hydration: App.tsx default-selects the first session and the
  11  |  * Replay-default mode immediately hydrates its frames into the store, so by
  12  |  * the time the page settles, row 0's title has already upgraded from cwd
  13  |  * basename to first user message. Tests below account for this.
  14  |  */
  15  | 
  16  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  17  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-sidebar-projects.js');
  18  | const SHOTS_DIR = path.resolve(
  19  |   __dirname,
  20  |   '../../docs/features/sidebar-title-project/screenshots',
  21  | );
  22  | const VIDS_DIR = path.resolve(
  23  |   __dirname,
  24  |   '../../docs/features/sidebar-title-project/videos',
  25  | );
  26  | fs.mkdirSync(SHOTS_DIR, { recursive: true });
  27  | fs.mkdirSync(VIDS_DIR, { recursive: true });
  28  | 
  29  | test.beforeEach(async ({ page }) => {
  30  |   await page.addInitScript({ path: MOCK_PATH });
  31  | });
  32  | 
  33  | test.describe('iter-2 Bug-X2: title↔project collision suppressed', () => {
  34  |   test('un-hydrated cwd-source titles that collide show "(no preview)"', async ({ page }) => {
  35  |     await page.goto('/');
  36  |     await page.getByTestId('session-row').first().waitFor();
  37  |     // After auto-select+hydrate of row 0:
  38  |     //   row 0 → user-message title (no collision)
  39  |     //   rows 1, 2 → cwd "agent-viz" → collide → suppressed
  40  |     //   row 3 → disambig "src" vs "agent-viz/src" → no collision
  41  |     //   row 4 → cwd "Private" → collide → suppressed
  42  |     //   row 5 → no cwd → falls to id source → no collision
  43  |     // Expected suppressed count: 3.
  44  |     const suppressed = page.locator(
  45  |       '[data-testid="session-row-title"][data-title-collision="suppressed"]',
  46  |     );
  47  |     await expect(suppressed).toHaveCount(3);
  48  |     const n = await suppressed.count();
  49  |     for (let i = 0; i < n; i++) {
  50  |       await expect(suppressed.nth(i)).toHaveText('(no preview)');
  51  |       await expect(suppressed.nth(i)).toHaveAttribute(
  52  |         'title',
  53  |         'No first-user-message preview yet',
  54  |       );
  55  |     }
  56  |   });
  57  | 
  58  |   test('placeholder is muted (italic + tertiary text)', async ({ page }) => {
  59  |     await page.goto('/');
  60  |     const suppressed = page
  61  |       .locator('[data-testid="session-row-title"][data-title-collision="suppressed"]')
  62  |       .first();
  63  |     await expect(suppressed).toBeVisible();
  64  |     const style = await suppressed.evaluate((el) => {
  65  |       const cs = getComputedStyle(el);
  66  |       return { color: cs.color, fontStyle: cs.fontStyle };
  67  |     });
  68  |     expect(style.fontStyle).toBe('italic');
  69  |     const project = page.getByTestId('session-row-project').first();
  70  |     const projectColor = await project.evaluate((el) => getComputedStyle(el).color);
  71  |     expect(style.color).not.toBe(projectColor);
  72  |   });
  73  | 
  74  |   test('no row renders identical strings in title and project lines', async ({ page }) => {
  75  |     await page.goto('/');
  76  |     await page.getByTestId('session-row').first().waitFor();
  77  |     const rows = page.getByTestId('session-row');
  78  |     const count = await rows.count();
  79  |     expect(count).toBeGreaterThan(0);
  80  |     for (let i = 0; i < count; i++) {
  81  |       const t = (await rows.nth(i).getByTestId('session-row-title').innerText()).trim();
  82  |       const p = (await rows.nth(i).getByTestId('session-row-project').innerText()).trim();
  83  |       expect(t, `row ${i}: title "${t}" must not equal project "${p}"`).not.toBe(p);
  84  |     }
  85  |   });
  86  | 
  87  |   test('parent-disambig row keeps a real title (basename "src" ≠ "agent-viz/src")', async ({ page }) => {
  88  |     await page.goto('/');
  89  |     const disambigRow = page.getByTestId('session-row').filter({
  90  |       has: page.locator('[data-project-source="parent-disambig"]'),
  91  |     });
  92  |     await expect(disambigRow).toHaveCount(1);
  93  |     const title = disambigRow.getByTestId('session-row-title');
  94  |     expect(await title.getAttribute('data-title-collision')).toBeNull();
  95  |     await expect(title).not.toHaveText('(no preview)');
  96  |   });
  97  | 
  98  |   test('clicking a placeholder row upgrades its title to first-user-message', async ({ page }) => {
  99  |     await page.goto('/');
  100 |     const rows = page.getByTestId('session-row');
  101 |     await rows.first().waitFor();
  102 |     // Row 1 is un-hydrated at first paint (auto-select picked row 0).
  103 |     const targetTitle = rows.nth(1).getByTestId('session-row-title');
> 104 |     await expect(targetTitle).toHaveText('(no preview)');
      |                               ^ Error: expect(locator).toHaveText(expected) failed
  105 |     await rows.nth(1).click();
  106 |     await expect(targetTitle).toHaveText('Refactor the sidebar selectors module.', {
  107 |       timeout: 5000,
  108 |     });
  109 |     expect(await targetTitle.getAttribute('data-title-collision')).toBeNull();
  110 |     expect(await targetTitle.getAttribute('data-title-source')).toBe('user-message');
  111 |   });
  112 | });
  113 | 
  114 | test.describe('iter-2 AC-23 regression: other panes unaffected', () => {
  115 |   test('Replay → Overview swap renders cleanly; sidebar layout intact', async ({ page }) => {
  116 |     const errors: string[] = [];
  117 |     page.on('pageerror', (e) => errors.push(String(e)));
  118 |     page.on('console', (msg) => {
  119 |       if (msg.type() === 'error') errors.push(msg.text());
  120 |     });
  121 |     await page.goto('/');
  122 |     await page.getByTestId('session-row').first().click();
  123 |     await page.locator('button[title^="Overview"]').click();
  124 |     await page.waitForTimeout(500);
  125 |     const rows = page.getByTestId('session-row');
  126 |     await expect(rows).toHaveCount(6);
  127 |     const box = await rows.first().boundingBox();
  128 |     expect(box?.height).toBe(72);
  129 |     // Filter mock-IPC artifacts (the test fixture stubs `plugin:event|unlisten`
  130 |     // without per-handler dispatch, which makes Tauri's JS API throw on
  131 |     // unmount). These are not iter-2 regressions.
  132 |     const meaningful = errors.filter(
  133 |       (e) =>
  134 |         !e.includes('HTMLCanvasElement') &&
  135 |         !e.toLowerCase().includes('hmr') &&
  136 |         !e.includes('vite') &&
  137 |         !e.includes('unregisterListener'),
  138 |     );
  139 |     expect(meaningful).toEqual([]);
  140 |   });
  141 | });
  142 | 
  143 | test.describe('iter-2 hero re-shoots', () => {
  144 |   test('iter2-01 sidebar dark — placeholder + hydrated mix', async ({ page }) => {
  145 |     await page.goto('/');
  146 |     await page.getByTestId('session-row').first().waitFor();
  147 |     await page.waitForTimeout(700);
  148 |     await page.screenshot({
  149 |       path: path.join(SHOTS_DIR, 'iter2-01-mixed-titles-dark.png'),
  150 |       fullPage: false,
  151 |     });
  152 |   });
  153 | 
  154 |   test('iter2-02 sidebar light — placeholder + hydrated mix', async ({ page }) => {
  155 |     await page.goto('/');
  156 |     await page.emulateMedia({ colorScheme: 'light' });
  157 |     await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  158 |     await page.getByTestId('session-row').first().waitFor();
  159 |     await page.waitForTimeout(700);
  160 |     await page.screenshot({
  161 |       path: path.join(SHOTS_DIR, 'iter2-02-mixed-titles-light.png'),
  162 |       fullPage: false,
  163 |     });
  164 |   });
  165 | 
  166 |   test('iter2-03 sidebar close-up dark', async ({ page }) => {
  167 |     await page.goto('/');
  168 |     await page.getByTestId('session-row').first().waitFor();
  169 |     await page.waitForTimeout(700);
  170 |     await page.locator('.session-list-scroller').first().screenshot({
  171 |       path: path.join(SHOTS_DIR, 'iter2-03-sidebar-close-up.png'),
  172 |     });
  173 |   });
  174 | 
  175 |   test('iter2-04 selected hydrated row close-up', async ({ page }) => {
  176 |     await page.goto('/');
  177 |     const row = page.getByTestId('session-row').nth(2);
  178 |     await row.click();
  179 |     await expect(row.getByTestId('session-row-title')).not.toHaveText('(no preview)', {
  180 |       timeout: 5000,
  181 |     });
  182 |     await row.screenshot({ path: path.join(SHOTS_DIR, 'iter2-04-selected-hydrated-row.png') });
  183 |   });
  184 | 
  185 |   test('iter2-05 placeholder vs hydrated single-row crops', async ({ page }) => {
  186 |     await page.goto('/');
  187 |     const rows = page.getByTestId('session-row');
  188 |     await rows.first().waitFor();
  189 |     // Row 1 is still un-hydrated.
  190 |     await rows.nth(1).screenshot({
  191 |       path: path.join(SHOTS_DIR, 'iter2-05a-placeholder-row.png'),
  192 |     });
  193 |     await rows.nth(1).click();
  194 |     await expect(rows.nth(1).getByTestId('session-row-title')).not.toHaveText(
  195 |       '(no preview)',
  196 |       { timeout: 5000 },
  197 |     );
  198 |     await rows.nth(1).screenshot({
  199 |       path: path.join(SHOTS_DIR, 'iter2-05b-hydrated-row.png'),
  200 |     });
  201 |   });
  202 | 
  203 |   test('iter2-demo video: scroll + select + watch titles upgrade', async ({ page }) => {
  204 |     await page.goto('/');
```