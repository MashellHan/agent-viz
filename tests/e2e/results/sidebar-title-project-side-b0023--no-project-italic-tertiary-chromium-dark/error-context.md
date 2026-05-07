# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sidebar-title-project.spec.ts >> sidebar-title-project: row anatomy >> AC-13: missing-cwd label is "(no project)" italic + tertiary
- Location: tests/e2e/sidebar-title-project.spec.ts:87:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "italic"
Received: "normal"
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
      - option "session live agent-viz cc Implement OAuth2 token refresh end-to-end. /Users/mengxiongha…orkspace/agent-viz · main · 47 spans · 3s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e23]: agent-viz
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Implement OAuth2 token refresh end-to-end. — From first user message" [ref=e25]: Implement OAuth2 token refresh end-to-end.
        - generic [ref=e26]: /Users/mengxiongha…orkspace/agent-viz · main · 47 spans · 3s ago
      - option "session live agent-viz cc Refactor the sidebar selectors module. /Users/mengxiongha…orkspace/agent-viz · feat/sidebar-title · 12 spans · 5s ago" [ref=e28] [cursor=pointer]:
        - generic [ref=e29]:
          - generic "session live" [ref=e30]:
            - generic [ref=e32]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e33]: agent-viz
          - 'generic "source: claude-code" [ref=e34]': cc
        - generic "Refactor the sidebar selectors module. — From first user message" [ref=e35]: Refactor the sidebar selectors module.
        - generic [ref=e36]: /Users/mengxiongha…orkspace/agent-viz · feat/sidebar-title · 12 spans · 5s ago
      - option "session live agent-viz cc Optimize the swimlane virtualizer for 5,000-span sessions. /Users/mengxiongha…orkspace/agent-viz · main · 88 spans · 8s ago" [ref=e38] [cursor=pointer]:
        - generic [ref=e39]:
          - generic "session live" [ref=e40]:
            - generic [ref=e42]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz" [ref=e43]: agent-viz
          - 'generic "source: claude-code" [ref=e44]': cc
        - generic "Optimize the swimlane virtualizer for 5,000-span sessions. — From first user message" [ref=e45]: Optimize the swimlane virtualizer for 5,000-span sessions.
        - generic [ref=e46]: /Users/mengxiongha…orkspace/agent-viz · main · 88 spans · 8s ago
      - option "session live agent-viz/src cc Audit selector files under src for dead code. /Users/mengxiongha…pace/agent-viz/src · feat/selectors · 18 spans · 12s ago" [ref=e48] [cursor=pointer]:
        - generic [ref=e49]:
          - generic "session live" [ref=e50]:
            - generic [ref=e52]: LIVE
          - generic "/Users/mengxionghan/workspace/agent-viz/src" [ref=e53]: agent-viz/src
          - 'generic "source: claude-code" [ref=e54]': cc
        - generic "Audit selector files under src for dead code. — From first user message" [ref=e55]: Audit selector files under src for dead code.
        - generic [ref=e56]: /Users/mengxiongha…pace/agent-viz/src · feat/selectors · 18 spans · 12s ago
      - option "session live Private cc Outline the Private vault redesign. /Users/mengxionghan/workspace/Private · main · 6 spans · 18s ago" [ref=e58] [cursor=pointer]:
        - generic [ref=e59]:
          - generic "session live" [ref=e60]:
            - generic [ref=e62]: LIVE
          - generic "/Users/mengxionghan/workspace/Private" [ref=e63]: Private
          - 'generic "source: claude-code" [ref=e64]': cc
        - generic "Outline the Private vault redesign. — From first user message" [ref=e65]: Outline the Private vault redesign.
        - generic [ref=e66]: /Users/mengxionghan/workspace/Private · main · 6 spans · 18s ago
      - option "session live (no project) cc Run an experiment without saving anything to disk. (no cwd) · 3 spans · 5s ago" [ref=e68] [cursor=pointer]:
        - generic [ref=e69]:
          - generic "session live" [ref=e70]:
            - generic [ref=e72]: LIVE
          - generic "No cwd recorded" [ref=e73]: (no project)
          - 'generic "source: claude-code" [ref=e74]': cc
        - generic "Run an experiment without saving anything to disk. — From first user message" [ref=e75]: Run an experiment without saving anything to disk.
        - generic [ref=e76]: (no cwd) · 3 spans · 5s ago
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
        - generic [ref=e212]: 6:20:16 PM · +00:00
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
  1   | import { expect, test } from '@playwright/test';
  2   | import path from 'node:path';
  3   | import fs from 'node:fs';
  4   | import { fileURLToPath } from 'node:url';
  5   | 
  6   | /**
  7   |  * sidebar-title-project e2e — verifies the new 3-line stacked sidebar row
  8   |  * (title / project / meta) per 00-spec AC-1..AC-23 and Designer §4-§10.
  9   |  *
  10  |  * Drives the Vite dev server with a 6-session mock that covers every
  11  |  * `data-project-source` value: basename, parent-disambig, missing.
  12  |  *
  13  |  * Real-Tauri-shell screenshots (AC-24..AC-26) are captured separately via
  14  |  * native `screencapture -l <window-id>` against `bun run tauri dev` and
  15  |  * filed alongside as `real-shell-*.png` per project memory rule.
  16  |  */
  17  | 
  18  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  19  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-sidebar-projects.js');
  20  | const SHOTS_DIR = path.resolve(
  21  |   __dirname,
  22  |   '../../docs/features/sidebar-title-project/screenshots',
  23  | );
  24  | const VIDS_DIR = path.resolve(
  25  |   __dirname,
  26  |   '../../docs/features/sidebar-title-project/videos',
  27  | );
  28  | fs.mkdirSync(SHOTS_DIR, { recursive: true });
  29  | fs.mkdirSync(VIDS_DIR, { recursive: true });
  30  | 
  31  | test.beforeEach(async ({ page }) => {
  32  |   await page.addInitScript({ path: MOCK_PATH });
  33  | });
  34  | 
  35  | test.describe('sidebar-title-project: row anatomy', () => {
  36  |   test('AC-1/AC-2/AC-7: row is 72px and contains title/project/meta in DOM order', async ({ page }) => {
  37  |     await page.goto('/');
  38  |     const rows = page.getByTestId('session-row');
  39  |     await expect(rows).toHaveCount(6);
  40  |     const first = rows.first();
  41  |     const box = await first.boundingBox();
  42  |     expect(box?.height).toBe(72);
  43  |     await expect(first.getByTestId('session-row-title')).toBeVisible();
  44  |     await expect(first.getByTestId('session-row-project')).toBeVisible();
  45  |     await expect(first.getByTestId('session-row-meta')).toBeVisible();
  46  |   });
  47  | 
  48  |   test('AC-3..AC-5: project line uses primary color + bold; meta is muted + smaller', async ({ page }) => {
  49  |     await page.goto('/');
  50  |     const project = page.getByTestId('session-row-project').first();
  51  |     const meta = page.getByTestId('session-row-meta').first();
  52  |     const projectStyle = await project.evaluate((el) => {
  53  |       const cs = getComputedStyle(el);
  54  |       return { color: cs.color, weight: cs.fontWeight, size: parseFloat(cs.fontSize) };
  55  |     });
  56  |     const metaStyle = await meta.evaluate((el) => {
  57  |       const cs = getComputedStyle(el);
  58  |       return { color: cs.color, weight: cs.fontWeight, size: parseFloat(cs.fontSize) };
  59  |     });
  60  |     // bold weight ≥ 700
  61  |     expect(parseInt(projectStyle.weight, 10)).toBeGreaterThanOrEqual(700);
  62  |     // project >= meta in size (designer: 13 vs 12)
  63  |     expect(projectStyle.size).toBeGreaterThanOrEqual(metaStyle.size);
  64  |     // project color != meta color (primary vs secondary)
  65  |     expect(projectStyle.color).not.toBe(metaStyle.color);
  66  |   });
  67  | 
  68  |   test('AC-8/AC-15: basename source label for /workspace/agent-viz', async ({ page }) => {
  69  |     await page.goto('/');
  70  |     const project = page.getByTestId('session-row-project').first();
  71  |     await expect(project).toHaveText('agent-viz');
  72  |     await expect(project).toHaveAttribute('data-project-source', 'basename');
  73  |     await expect(project).toHaveAttribute('title', '/Users/mengxionghan/workspace/agent-viz');
  74  |   });
  75  | 
  76  |   test('AC-10/AC-14: parent-disambig label for /workspace/agent-viz/src', async ({ page }) => {
  77  |     await page.goto('/');
  78  |     const disambigRow = page.getByTestId('session-row').filter({
  79  |       has: page.locator('[data-project-source="parent-disambig"]'),
  80  |     });
  81  |     await expect(disambigRow).toHaveCount(1);
  82  |     const project = disambigRow.getByTestId('session-row-project');
  83  |     await expect(project).toHaveText('agent-viz/src');
  84  |     await expect(project).toHaveAttribute('title', '/Users/mengxionghan/workspace/agent-viz/src');
  85  |   });
  86  | 
  87  |   test('AC-13: missing-cwd label is "(no project)" italic + tertiary', async ({ page }) => {
  88  |     await page.goto('/');
  89  |     const missingRow = page.getByTestId('session-row').filter({
  90  |       has: page.locator('[data-project-source="missing"]'),
  91  |     });
  92  |     await expect(missingRow).toHaveCount(1);
  93  |     const project = missingRow.getByTestId('session-row-project');
  94  |     await expect(project).toHaveText('(no project)');
  95  |     const style = await project.evaluate((el) => {
  96  |       const cs = getComputedStyle(el);
  97  |       return { fontStyle: cs.fontStyle, color: cs.color };
  98  |     });
> 99  |     expect(style.fontStyle).toBe('italic');
      |                             ^ Error: expect(received).toBe(expected) // Object.is equality
  100 |   });
  101 | 
  102 |   test('AC-17/AC-18: click selects, Enter/Space select, project line non-focusable', async ({ page }) => {
  103 |     await page.goto('/');
  104 |     const rows = page.getByTestId('session-row');
  105 |     // Click selects
  106 |     await rows.nth(4).click();
  107 |     await expect(rows.nth(4)).toHaveAttribute('aria-selected', 'true');
  108 |     // Project line is not its own tab stop
  109 |     const project = rows.nth(4).getByTestId('session-row-project');
  110 |     const tabIndex = await project.getAttribute('tabindex');
  111 |     expect(tabIndex).toBeNull();
  112 |     // Keyboard Enter on row selects
  113 |     await rows.nth(0).focus();
  114 |     await page.keyboard.press('Enter');
  115 |     await expect(rows.nth(0)).toHaveAttribute('aria-selected', 'true');
  116 |   });
  117 | 
  118 |   test('selection chrome: row-level only, project line color unchanged when selected', async ({ page }) => {
  119 |     await page.goto('/');
  120 |     const row = page.getByTestId('session-row').nth(0);
  121 |     const project = row.getByTestId('session-row-project');
  122 |     const colorBefore = await project.evaluate((el) => getComputedStyle(el).color);
  123 |     await row.click();
  124 |     await expect(row).toHaveAttribute('aria-selected', 'true');
  125 |     const colorAfter = await project.evaluate((el) => getComputedStyle(el).color);
  126 |     expect(colorAfter).toBe(colorBefore);
  127 |   });
  128 | 
  129 |   test('AC-23 smoke: overview / flow render after row-height bump (post swimlane-retire)', async ({ page }) => {
  130 |     await page.goto('/');
  131 |     // ensure default selection happens
  132 |     await page.getByTestId('session-row').first().click();
  133 |     // Flow tab (default)
  134 |     await expect(page.locator('button[title^="Flow"]')).toBeVisible();
  135 |     // Switch to Overview
  136 |     await page.locator('button[title^="Overview"]').click();
  137 |     await page.waitForTimeout(300);
  138 |     // No console error noise from layout
  139 |   });
  140 | });
  141 | 
  142 | test.describe('sidebar-title-project: showcase captures', () => {
  143 |   test('hero-01 sidebar populated (whole window, default selection)', async ({ page }) => {
  144 |     await page.goto('/');
  145 |     await page.getByTestId('session-row').first().waitFor();
  146 |     await page.waitForTimeout(400);
  147 |     await page.screenshot({ path: path.join(SHOTS_DIR, '01-sidebar-multi-project-dark.png'), fullPage: false });
  148 |   });
  149 | 
  150 |   test('hero-02 sidebar populated (light theme)', async ({ page }) => {
  151 |     await page.goto('/');
  152 |     await page.emulateMedia({ colorScheme: 'light' });
  153 |     await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  154 |     await page.waitForTimeout(300);
  155 |     await page.screenshot({ path: path.join(SHOTS_DIR, '02-sidebar-multi-project-light.png'), fullPage: false });
  156 |   });
  157 | 
  158 |   test('hero-03 sidebar close-up (left pane crop)', async ({ page }) => {
  159 |     await page.goto('/');
  160 |     await page.getByTestId('session-row').first().waitFor();
  161 |     await page.waitForTimeout(300);
  162 |     const left = page.locator('.session-list-scroller').first();
  163 |     await left.screenshot({ path: path.join(SHOTS_DIR, '03-sidebar-close-up.png') });
  164 |   });
  165 | 
  166 |   test('hero-04 selected-row close-up (accent rail visible)', async ({ page }) => {
  167 |     await page.goto('/');
  168 |     const row = page.getByTestId('session-row').nth(2);
  169 |     await row.click();
  170 |     await page.waitForTimeout(200);
  171 |     await row.screenshot({ path: path.join(SHOTS_DIR, '04-selected-row-accent-rail.png') });
  172 |   });
  173 | 
  174 |   test('hero-05 disambig + missing rows (close-up)', async ({ page }) => {
  175 |     await page.goto('/');
  176 |     await page.waitForTimeout(300);
  177 |     const disambigRow = page.getByTestId('session-row').filter({
  178 |       has: page.locator('[data-project-source="parent-disambig"]'),
  179 |     }).first();
  180 |     await disambigRow.screenshot({ path: path.join(SHOTS_DIR, '05-disambig-row.png') });
  181 |     const missingRow = page.getByTestId('session-row').filter({
  182 |       has: page.locator('[data-project-source="missing"]'),
  183 |     }).first();
  184 |     await missingRow.screenshot({ path: path.join(SHOTS_DIR, '06-missing-cwd-row.png') });
  185 |   });
  186 | 
  187 |   test('hero-06 overview regression smoke (left pane intact under overview, post swimlane-retire)', async ({ page }) => {
  188 |     await page.goto('/');
  189 |     await page.getByTestId('session-row').first().click();
  190 |     await page.locator('button[title^="Overview"]').click();
  191 |     await page.waitForTimeout(500);
  192 |     await page.screenshot({ path: path.join(SHOTS_DIR, '07-overview-pane-regression.png'), fullPage: false });
  193 |   });
  194 | 
  195 |   test('hero-07 overview regression smoke', async ({ page }) => {
  196 |     await page.goto('/');
  197 |     await page.getByTestId('session-row').first().click();
  198 |     await page.locator('button[title^="Overview"]').click();
  199 |     await page.waitForTimeout(700);
```