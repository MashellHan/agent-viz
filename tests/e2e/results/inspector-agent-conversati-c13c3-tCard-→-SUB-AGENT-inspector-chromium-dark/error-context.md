# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: inspector-agent-conversation.spec.ts >> inspector-agent-conversation — selection wiring (AC9-AC14) >> AC10: click SubAgentCard → SUB AGENT inspector
- Location: tests/e2e/inspector-agent-conversation.spec.ts:178:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('sub-agent-card').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByTestId('sub-agent-card').first()

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e6]:
      - text: Sessions
      - generic [ref=e7]: 1 · 1 live
    - tablist "Session lifecycle filter" [ref=e8]:
      - tab "Live" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Live
        - generic [ref=e11]: 1 + 0
      - tab "Ended" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Ended
        - generic [ref=e14]: "0"
    - listbox "Sessions" [ref=e16]:
      - option "session live claude-code-subagents cc 我今天学习到了claude code的subagent 帮我详解一下这个功能 /Users/dev/learn/claude-code-subagents · main · 30 spans · 5s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/learn/claude-code-subagents" [ref=e23]: claude-code-subagents
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "我今天学习到了claude code的subagent 帮我详解一下这个功能 — From first user message" [ref=e25]: 我今天学习到了claude code的subagent 帮我详解一下这个功能
        - generic [ref=e26]: /Users/dev/learn/claude-code-subagents · main · 30 spans · 5s ago
  - main [ref=e27]:
    - generic [ref=e28]:
      - button "Flow" [ref=e29] [cursor=pointer]
      - button "Replay" [ref=e30] [cursor=pointer]
      - button "Overview" [ref=e31] [cursor=pointer]
    - generic [ref=e32]:
      - generic [ref=e33]:
        - generic [ref=e34]:
          - generic "我今天学习到了claude code的subagent 帮我详解一下这个功能 — From first user message" [ref=e35]: 我今天学习到了claude code的subagent 帮我详解一下这个功能
          - generic "session active" [ref=e36]:
            - generic [ref=e37]: ACTIVE
        - generic [ref=e38]:
          - generic [ref=e39]: /Users/dev/learn/claude-code-subagents
          - text: · main
      - button "MAIN AGENT" [ref=e40] [cursor=pointer]:
        - generic [ref=e41]:
          - generic [ref=e42]: MAIN AGENT
          - generic "main agent active" [ref=e43]:
            - generic [ref=e44]: ACTIVE
        - generic [ref=e47]:
          - generic [ref=e48]:
            - generic [ref=e49]: "30"
            - generic [ref=e50]: spans
          - generic [ref=e51]: ·
          - generic [ref=e52]:
            - generic [ref=e53]: "0"
            - generic [ref=e54]: files
          - generic [ref=e55]: ·
          - generic [ref=e56]:
            - generic [ref=e57]: "0"
            - generic [ref=e58]: tok
          - generic [ref=e59]: ·
          - generic [ref=e60]:
            - generic [ref=e61]: started
            - generic [ref=e62]: 8m ago
        - 'status "Now: BASH, ls -la docs/, 5s ago" [ref=e63]':
          - generic [ref=e64]:
            - img [ref=e65]
            - generic [ref=e67]: BASH
            - generic [ref=e68]: 5s ago
          - paragraph [ref=e69]: ls -la docs/
      - region "SUB-AGENTS" [ref=e70]:
        - generic [ref=e72]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e73]:
          - generic [ref=e74]:
            - tablist "Sub-agent status filter" [ref=e75]:
              - tab "Active 0 sub-agents" [selected] [ref=e76]:
                - generic [ref=e77]: Active
                - generic [ref=e78]: "0"
                - generic [ref=e79]: 0 sub-agents
              - tab "All 9 sub-agents" [ref=e80] [cursor=pointer]:
                - generic [ref=e81]: All
                - generic [ref=e82]: "9"
                - generic [ref=e83]: 9 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e84]:
                - generic [ref=e85]: Done
                - generic [ref=e86]: "0"
                - generic [ref=e87]: 0 sub-agents
              - tab "Failed 9 sub-agents" [ref=e88] [cursor=pointer]:
                - generic [ref=e89]: Failed
                - generic [ref=e90]: "9"
                - generic [ref=e91]: 9 sub-agents
            - generic [ref=e92]: 9 total
        - region "Agent roster" [ref=e93]:
          - status "pm, idle" [ref=e94]:
            - generic [ref=e97]: PM
            - generic [ref=e99]: —
            - generic [ref=e100]: —
          - status "designer, idle" [ref=e101]:
            - generic [ref=e104]: DESIGNER
            - generic [ref=e106]: —
            - generic [ref=e107]: —
          - status "dev, idle" [ref=e108]:
            - generic [ref=e111]: DEV
            - generic [ref=e113]: —
            - generic [ref=e114]: —
          - status "qa, idle" [ref=e115]:
            - generic [ref=e118]: QA
            - generic [ref=e120]: —
            - generic [ref=e121]: —
          - status "reviewer, idle" [ref=e122]:
            - generic [ref=e125]: REVIEWER
            - generic [ref=e127]: —
            - generic [ref=e128]: —
          - status "other, active, READ /Users/dev/learn/notes/overview-of-task-tool.md" [ref=e129]:
            - generic [ref=e130]:
              - generic [ref=e132]: OTHER
              - generic [ref=e133]: ×9
            - generic [ref=e134]:
              - img [ref=e135]
              - generic [ref=e138]: READ
              - generic [ref=e139]: → /Users/dev/learn/notes/overview-of-task-tool.md
            - generic [ref=e140]: 1m ago
        - generic [ref=e141]: No sub-agents are active right now. Switch to All or Done to review history.
      - region "Files touched" [ref=e142]:
        - generic [ref=e143]:
          - generic [ref=e144]: FILES TOUCHED
          - generic [ref=e145]: (0)
        - generic [ref=e146]: No files touched yet.
      - img "Activity over the last minute" [ref=e147]:
        - generic [ref=e149]: main
  - complementary [ref=e152]:
    - complementary "Inspector" [ref=e153]:
      - separator "Resize inspector" [ref=e154]
      - generic [ref=e156]:
        - generic [ref=e157]:
          - heading "Inspector" [level=2] [ref=e158]
          - navigation "Breadcrumb" [ref=e159]:
            - generic [ref=e160]: claude-code-su…
          - button "Collapse inspector" [ref=e161] [cursor=pointer]:
            - img [ref=e162]
        - generic [ref=e164]: Auto-following · step 1
      - generic [ref=e165]:
        - generic [ref=e166]:
          - img [ref=e167]
          - generic [ref=e170]: USER
          - generic [ref=e171]: step 1 / 30
          - generic [ref=e172]: +0:00
        - generic "我今天学习到了claude code的subagent 帮我详解一下这个功能" [ref=e173]
        - generic [ref=e174]: 5:59:42 PM · +00:00
      - generic [ref=e176]: 我今天学习到了claude code的subagent 帮我详解一下这个功能
      - generic [ref=e177]:
        - generic [ref=e178]: ACTIONS
        - generic [ref=e179]:
          - button "Copy text" [ref=e180] [cursor=pointer]:
            - generic [ref=e181]: 📋
            - generic [ref=e182]: Copy text
          - button "Previous step" [disabled] [ref=e183] [cursor=pointer]: ◀
          - button "Next step" [ref=e184] [cursor=pointer]: ▶
      - generic [ref=e185]:
        - generic [ref=e186]: CONTEXT
        - generic [ref=e187]:
          - generic [ref=e188]:
            - generic [ref=e189]: ◀
            - generic [ref=e190]: no prev step
          - generic [ref=e191]:
            - generic [ref=e192]: ▶
            - generic [ref=e193]: ASSISTANT
            - generic "Let me dispatch parallel research agents" [ref=e194]
  - contentinfo [ref=e195]:
    - generic "我今天学习到了claude code的subagent 帮我详解一下这个功能" [ref=e196]:
      - generic [ref=e197]: "Selection: USER"
      - generic [ref=e198]: · "我今天学习到了claude code的subagent 帮我详解一下这个功能"
    - generic [ref=e199]: ↑↓ navigate
    - generic [ref=e200]: Enter open
    - generic [ref=e201]: ⌘R rescan
    - generic [ref=e202]: ⌘⇧D theme
    - generic [ref=e203]: ⌘B inspector
    - generic [ref=e204]: Space play
    - generic [ref=e205]: ← → step
    - generic [ref=e206]: T toggle view
    - generic [ref=e207]: / search
    - generic [ref=e208]: 1 sessions, 1 live
```

# Test source

```ts
  83  |     await expect(handle).toHaveAttribute('aria-valuenow', '560');
  84  |   });
  85  | 
  86  |   test('AC2/AC3: drag widens panel; release sticks', async ({ page }) => {
  87  |     await page.setViewportSize({ width: 1600, height: 900 });
  88  |     await page.goto('/');
  89  |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  90  |     const handle = page.getByTestId('inspector-resize');
  91  |     const startBox = await handle.boundingBox();
  92  |     if (!startBox) throw new Error('handle not measurable');
  93  |     // Drag leftward by 100 px → widen by ~100 px.
  94  |     await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
  95  |     await page.mouse.down();
  96  |     // One-shot move with steps so all mousemoves dispatch at OS level before
  97  |     // React re-renders enough to detach handlers. We expect width to grow
  98  |     // by ~100 px (560 → ~660).
  99  |     await page.mouse.move(startBox.x - 100, startBox.y + startBox.height / 2, { steps: 20 });
  100 |     await page.waitForTimeout(50);
  101 |     await page.mouse.up();
  102 |     // Width grew (560 → ~660). Allow latitude for layout containment / responsive
  103 |     // auto-collapse. Just assert it grew significantly.
  104 |     const w = await widthOf(page.getByTestId('inspector'));
  105 |     expect(w).toBeGreaterThan(580);
  106 |   });
  107 | 
  108 |   test('AC4: width persists across reload (localStorage)', async ({ page }) => {
  109 |     await page.setViewportSize({ width: 1600, height: 900 });
  110 |     await page.goto('/');
  111 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  112 |     await page.evaluate(() => {
  113 |       window.localStorage.setItem('agent-viz.inspector.width', '720');
  114 |     });
  115 |     await page.reload();
  116 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  117 |     await expectWidth(page, 720);
  118 |   });
  119 | 
  120 |   test('AC6: width clamps to [320, 1600]', async ({ page }) => {
  121 |     await page.setViewportSize({ width: 2000, height: 900 });
  122 |     await page.goto('/');
  123 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  124 |     await page.evaluate(() => window.localStorage.setItem('agent-viz.inspector.width', '99'));
  125 |     await page.reload();
  126 |     await expect(page.getByTestId('inspector')).toBeVisible();
  127 |     await expectWidth(page, 320);
  128 |     await page.evaluate(() => window.localStorage.setItem('agent-viz.inspector.width', '5000'));
  129 |     await page.reload();
  130 |     await expect(page.getByTestId('inspector')).toBeVisible();
  131 |     await expectWidth(page, 1600);
  132 |   });
  133 | 
  134 |   test('AC7: keyboard resize ←/→/Home/End on focused handle', async ({ page }) => {
  135 |     await page.setViewportSize({ width: 2000, height: 900 });
  136 |     await page.goto('/');
  137 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  138 |     const handle = page.getByTestId('inspector-resize');
  139 |     await handle.focus();
  140 |     await page.keyboard.press('ArrowLeft');
  141 |     await expectWidth(page, 576);
  142 |     await page.keyboard.press('Shift+ArrowLeft');
  143 |     await expectWidth(page, 640);
  144 |     await page.keyboard.press('Home');
  145 |     await expectWidth(page, 320);
  146 |     await page.keyboard.press('End');
  147 |     await expectWidth(page, 1600);
  148 |   });
  149 | 
  150 |   test('AC8: double-click resets to default 560', async ({ page }) => {
  151 |     await page.setViewportSize({ width: 2000, height: 900 });
  152 |     await page.goto('/');
  153 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  154 |     const handle = page.getByTestId('inspector-resize');
  155 |     await handle.focus();
  156 |     await page.keyboard.press('End');
  157 |     await expectWidth(page, 1600);
  158 |     await handle.dblclick();
  159 |     await expectWidth(page, 560);
  160 |   });
  161 | });
  162 | 
  163 | // ─── Selection wiring (B2, AC9-AC14) ──────────────────────────────────────
  164 | test.describe('inspector-agent-conversation — selection wiring (AC9-AC14)', () => {
  165 |   test('AC9: click MainAgentStrip → MAIN AGENT inspector', async ({ page }) => {
  166 |     await page.setViewportSize({ width: 1600, height: 900 });
  167 |     await page.goto('/');
  168 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  169 |     const strip = page.getByTestId('main-agent-strip');
  170 |     await expect(strip).toBeVisible();
  171 |     await strip.click();
  172 |     const header = page.getByTestId('inspector-agent-header');
  173 |     await expect(header).toBeVisible({ timeout: 3000 });
  174 |     await expect(header).toHaveAttribute('data-agent-kind', 'main');
  175 |     await expect(page.getByTestId('inspector-agent-badge')).toHaveText('MAIN AGENT');
  176 |   });
  177 | 
  178 |   test('AC10: click SubAgentCard → SUB AGENT inspector', async ({ page }) => {
  179 |     await page.setViewportSize({ width: 1600, height: 900 });
  180 |     await page.goto('/');
  181 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  182 |     const card = page.getByTestId('sub-agent-card').first();
> 183 |     await expect(card).toBeVisible();
      |                        ^ Error: expect(locator).toBeVisible() failed
  184 |     await card.click();
  185 |     const header = page.getByTestId('inspector-agent-header');
  186 |     await expect(header).toBeVisible({ timeout: 3000 });
  187 |     await expect(header).toHaveAttribute('data-agent-kind', 'sub');
  188 |     await expect(page.getByTestId('inspector-agent-badge')).toHaveText('SUB AGENT');
  189 |     await expect(page.getByTestId('inspector-agent-label')).toContainText('subagent');
  190 |   });
  191 | 
  192 |   test('AC14: Esc clears agent selection back to empty', async ({ page }) => {
  193 |     await page.setViewportSize({ width: 1600, height: 900 });
  194 |     await page.goto('/');
  195 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  196 |     await page.getByTestId('sub-agent-card').first().click();
  197 |     await expect(page.getByTestId('inspector-agent-header')).toBeVisible();
  198 |     // Move focus to body so global Esc handler is allowed (the ReplayShell
  199 |     // listener whitelists Escape only when target isn't an INPUT). Then press.
  200 |     await page.locator('body').click({ position: { x: 50, y: 200 } });
  201 |     await page.keyboard.press('Escape');
  202 |     await page.waitForTimeout(300);
  203 |     // Selection cleared → no agent header.
  204 |     await expect(page.getByTestId('inspector-agent-header')).toHaveCount(0);
  205 |   });
  206 | });
  207 | 
  208 | // ─── Conversation header & body (B3, AC15-AC22) ───────────────────────────
  209 | test.describe('inspector-agent-conversation — conversation chrome (AC15-AC22)', () => {
  210 |   test('AC15: header row 1 has badge + label + N turns chip', async ({ page }) => {
  211 |     await page.setViewportSize({ width: 1600, height: 900 });
  212 |     await page.goto('/');
  213 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  214 |     await page.getByTestId('main-agent-strip').click();
  215 |     await expect(page.getByTestId('inspector-agent-badge')).toBeVisible({ timeout: 3000 });
  216 |     await expect(page.getByTestId('inspector-agent-label')).toBeVisible();
  217 |     await expect(page.getByTestId('inspector-agent-count')).toContainText(/\d+ turn/);
  218 |   });
  219 | 
  220 |   test('AC16: header row 2 carries parent session crumb', async ({ page }) => {
  221 |     await page.setViewportSize({ width: 1600, height: 900 });
  222 |     await page.goto('/');
  223 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  224 |     await page.getByTestId('main-agent-strip').click();
  225 |     await expect(page.getByTestId('inspector-agent-crumb')).toBeVisible({ timeout: 3000 });
  226 |   });
  227 | 
  228 |   test('AC20: scroll-behavior is auto (no smooth animation)', async ({ page }) => {
  229 |     await page.setViewportSize({ width: 1600, height: 900 });
  230 |     await page.goto('/');
  231 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  232 |     await page.getByTestId('main-agent-strip').click();
  233 |     const scroll = page.getByTestId('agent-convo-scroll');
  234 |     await expect(scroll).toBeVisible({ timeout: 3000 });
  235 |     const sb = await scroll.evaluate((el) => getComputedStyle(el).scrollBehavior);
  236 |     expect(sb).toBe('auto');
  237 |   });
  238 | 
  239 |   test('AC18/AC19/AC22: pill is hidden when pinned, scroll resets on agent change', async ({ page }) => {
  240 |     await page.setViewportSize({ width: 1600, height: 900 });
  241 |     await page.goto('/');
  242 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  243 |     await page.getByTestId('main-agent-strip').click();
  244 |     const pill = page.getByTestId('agent-convo-jump-pill');
  245 |     await expect(pill).toHaveAttribute('data-visible', 'false');
  246 |     await page.getByTestId('sub-agent-card').first().click();
  247 |     await expect(page.getByTestId('inspector-agent-header')).toBeVisible();
  248 |     await expect(pill).toHaveAttribute('data-visible', 'false');
  249 |   });
  250 | });
  251 | 
  252 | // ─── Hero capture + no-console-errors (AC25-AC26) ─────────────────────────
  253 | test.describe('inspector-agent-conversation — hero shots + console hygiene', () => {
  254 |   test('Hero 1: default 560-width inspector with MAIN AGENT transcript', async ({ page }) => {
  255 |     await page.setViewportSize({ width: 1600, height: 900 });
  256 |     await page.goto('/');
  257 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  258 |     await page.getByTestId('main-agent-strip').click();
  259 |     await expect(page.getByTestId('inspector-agent-header')).toBeVisible({ timeout: 3000 });
  260 |     await page.waitForTimeout(300);
  261 |     await page.screenshot({
  262 |       path: path.join(SHOTS_DIR, '01-default-560-main-agent-transcript.png'),
  263 |       fullPage: false,
  264 |     });
  265 |   });
  266 | 
  267 |   test('Hero 2: SUB AGENT transcript with badge clearly above the fold', async ({ page }) => {
  268 |     await page.setViewportSize({ width: 1600, height: 900 });
  269 |     await page.goto('/');
  270 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  271 |     await page.getByTestId('sub-agent-card').first().click();
  272 |     await expect(page.getByTestId('inspector-agent-header')).toBeVisible({ timeout: 3000 });
  273 |     await expect(page.getByTestId('inspector-agent-badge')).toHaveText('SUB AGENT');
  274 |     await page.waitForTimeout(300);
  275 |     await page.screenshot({
  276 |       path: path.join(SHOTS_DIR, '02-sub-agent-transcript-with-badge.png'),
  277 |       fullPage: false,
  278 |     });
  279 |   });
  280 | 
  281 |   test('Hero 3: widened inspector mid-resize (~944 px)', async ({ page }) => {
  282 |     await page.setViewportSize({ width: 1600, height: 900 });
  283 |     await page.goto('/');
```