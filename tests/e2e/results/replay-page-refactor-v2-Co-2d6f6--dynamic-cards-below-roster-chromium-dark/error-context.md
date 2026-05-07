# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-page-refactor-v2.spec.ts >> Coexistence and AC17 above-the-fold >> AC16: SubAgentCardList still renders dynamic cards below roster
- Location: tests/e2e/replay-page-refactor-v2.spec.ts:230:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('agent-detail-cards')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByTestId('agent-detail-cards')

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
      - option "session live agent-viz cc Ship replay refactor v2 /Users/dev/workspace/agent-viz · main · 23 spans · 1s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/workspace/agent-viz" [ref=e23]: agent-viz
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Ship replay refactor v2 — From first user message" [ref=e25]: Ship replay refactor v2
        - generic [ref=e26]: /Users/dev/workspace/agent-viz · main · 23 spans · 1s ago
  - main [ref=e27]:
    - generic [ref=e28]:
      - button "Flow" [ref=e29] [cursor=pointer]
      - button "Replay" [ref=e30] [cursor=pointer]
      - button "Overview" [ref=e31] [cursor=pointer]
    - generic [ref=e32]:
      - generic [ref=e33]:
        - generic [ref=e34]:
          - generic "Ship replay refactor v2 — From first user message" [ref=e35]: Ship replay refactor v2
          - generic "session active" [ref=e36]:
            - generic [ref=e37]: ACTIVE
        - generic [ref=e38]:
          - generic [ref=e39]: /Users/dev/workspace/agent-viz
          - text: · main
      - button "MAIN AGENT" [ref=e40] [cursor=pointer]:
        - generic [ref=e41]:
          - generic [ref=e42]: MAIN AGENT
          - generic "main agent active" [ref=e43]:
            - generic [ref=e44]: ACTIVE
        - generic [ref=e47]:
          - generic [ref=e48]:
            - generic [ref=e49]: "23"
            - generic [ref=e50]: spans
          - generic [ref=e51]: ·
          - generic [ref=e52]:
            - generic [ref=e53]: "1"
            - generic [ref=e54]: files
          - generic [ref=e55]: ·
          - generic [ref=e56]:
            - generic [ref=e57]: "0"
            - generic [ref=e58]: tok
          - generic [ref=e59]: ·
          - generic [ref=e60]:
            - generic [ref=e61]: started
            - generic [ref=e62]: 8m ago
        - 'status "Now: BASH, bun run typecheck && bun run test && bun run lint --fix --ca…, just now" [ref=e63]':
          - generic [ref=e64]:
            - img [ref=e65]
            - generic [ref=e67]: BASH
            - generic [ref=e68]: just now
          - paragraph [ref=e69]: bun run typecheck && bun run test && bun run lint --fix --ca…
      - region "SUB-AGENTS" [ref=e70]:
        - generic [ref=e72]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e73]:
          - generic [ref=e74]:
            - tablist "Sub-agent status filter" [ref=e75]:
              - tab "Active 4 sub-agents" [selected] [ref=e76]:
                - generic [ref=e77]: Active
                - generic [ref=e78]: "4"
                - generic [ref=e79]: 4 sub-agents
              - tab "All 6 sub-agents" [ref=e80] [cursor=pointer]:
                - generic [ref=e81]: All
                - generic [ref=e82]: "6"
                - generic [ref=e83]: 6 sub-agents
              - tab "Done 1 sub-agent" [ref=e84] [cursor=pointer]:
                - generic [ref=e85]: Done
                - generic [ref=e86]: "1"
                - generic [ref=e87]: 1 sub-agent
              - tab "Failed 1 sub-agent" [ref=e88] [cursor=pointer]:
                - generic [ref=e89]: Failed
                - generic [ref=e90]: "1"
                - generic [ref=e91]: 1 sub-agent
            - generic [ref=e92]: 6 total
        - region "Agent roster" [ref=e93]:
          - status "pm, idle" [ref=e94]:
            - generic [ref=e97]: PM
            - generic [ref=e99]: —
            - generic [ref=e100]: —
          - button "designer, active, BASH open mockup.fig" [ref=e101] [cursor=pointer]:
            - generic [ref=e104]: DESIGNER
            - generic [ref=e105]:
              - img [ref=e106]
              - generic [ref=e108]: BASH
              - generic [ref=e109]: → open mockup.fig
            - generic [ref=e110]: just now
          - status "dev, active, BASH bun run dev" [ref=e111]:
            - generic [ref=e112]:
              - generic [ref=e114]: DEV
              - generic [ref=e115]: ×3
            - generic [ref=e116]:
              - img [ref=e117]
              - generic [ref=e119]: BASH
              - generic [ref=e120]: → bun run dev
            - generic [ref=e121]: just now
          - status "qa, recently-finished, RETURN ok" [ref=e122]:
            - generic [ref=e125]: QA
            - generic [ref=e126]:
              - img [ref=e127]
              - generic [ref=e131]: RETURN
              - generic [ref=e132]: → ok
            - generic [ref=e133]: finished 10s ago
          - status "reviewer, error, RETURN failed" [ref=e134]:
            - generic [ref=e137]: REVIEWER
            - generic [ref=e139]: "failed: Pre-merge review"
            - generic [ref=e140]: 25s ago
        - tabpanel [ref=e141]:
          - article "sub-agent Spec component visuals" [ref=e142] [cursor=pointer]:
            - generic [ref=e143]:
              - generic [ref=e144]: SUB AGENT
              - generic [ref=e146]: ACTIVE
              - generic [ref=e147]: designer
              - generic [ref=e148]: 4s ago
            - generic "Spec component visuals" [ref=e149]
            - button "Open in Replay →" [ref=e151]
          - article "sub-agent Build CurrentActionBlock" [ref=e152] [cursor=pointer]:
            - generic [ref=e153]:
              - generic [ref=e154]: SUB AGENT
              - generic [ref=e156]: ACTIVE
              - generic [ref=e157]: dev
              - generic [ref=e158]: 3s ago
            - generic "Build CurrentActionBlock" [ref=e159]
            - button "Open in Replay →" [ref=e161]
          - article "sub-agent Build SubAgentRosterStrip" [ref=e162] [cursor=pointer]:
            - generic [ref=e163]:
              - generic [ref=e164]: SUB AGENT
              - generic [ref=e166]: ACTIVE
              - generic [ref=e167]: dev
              - generic [ref=e168]: 2s ago
            - generic "Build SubAgentRosterStrip" [ref=e169]
            - button "Open in Replay →" [ref=e171]
          - article "sub-agent Wire selectors" [ref=e172] [cursor=pointer]:
            - generic [ref=e173]:
              - generic [ref=e174]: SUB AGENT
              - generic [ref=e176]: ACTIVE
              - generic [ref=e177]: dev
              - generic [ref=e178]: 6s ago
            - generic "Wire selectors" [ref=e179]
            - button "Open in Replay →" [ref=e181]
      - region "Files touched" [ref=e182]:
        - generic [ref=e183]:
          - generic [ref=e184]: FILES TOUCHED
          - generic [ref=e185]: (1)
        - list [ref=e186]:
          - listitem [ref=e187]:
            - generic "src/replay/CurrentActionBlock.tsx" [ref=e188]
            - generic [ref=e190]: edit
            - generic [ref=e191]: 9s ago
            - button "Reveal src/replay/CurrentActionBlock.tsx in Finder" [ref=e192] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e193]:
        - generic [ref=e195]: main
        - generic [ref=e206]: cccccc
        - generic [ref=e211]: cccccc
        - generic [ref=e216]: subs
  - complementary [ref=e224]:
    - complementary "Inspector" [ref=e225]:
      - separator "Resize inspector" [ref=e226]
      - generic [ref=e228]:
        - generic [ref=e229]:
          - heading "Inspector" [level=2] [ref=e230]
          - navigation "Breadcrumb" [ref=e231]:
            - generic [ref=e232]: agent-viz
          - button "Collapse inspector" [ref=e233] [cursor=pointer]:
            - img [ref=e234]
        - generic [ref=e236]: Auto-following · step 1
      - generic [ref=e237]:
        - generic [ref=e238]:
          - img [ref=e239]
          - generic [ref=e242]: USER
          - generic [ref=e243]: step 1 / 23
          - generic [ref=e244]: +0:00
        - generic "Ship replay refactor v2" [ref=e245]
        - generic [ref=e246]: 4:55:12 PM · +00:00
      - generic [ref=e248]: Ship replay refactor v2
      - generic [ref=e249]:
        - generic [ref=e250]: ACTIONS
        - generic [ref=e251]:
          - button "Copy text" [ref=e252] [cursor=pointer]:
            - generic [ref=e253]: 📋
            - generic [ref=e254]: Copy text
          - button "Previous step" [disabled] [ref=e255] [cursor=pointer]: ◀
          - button "Next step" [ref=e256] [cursor=pointer]: ▶
      - generic [ref=e257]:
        - generic [ref=e258]: CONTEXT
        - generic [ref=e259]:
          - generic [ref=e260]:
            - generic [ref=e261]: ◀
            - generic [ref=e262]: no prev step
          - generic [ref=e263]:
            - generic [ref=e264]: ▶
            - generic [ref=e265]: SUBAGENT
            - generic "reviewer" [ref=e266]
  - contentinfo [ref=e267]:
    - generic "Ship replay refactor v2" [ref=e268]:
      - generic [ref=e269]: "Selection: USER"
      - generic [ref=e270]: · "Ship replay refactor v2"
    - generic [ref=e271]: ↑↓ navigate
    - generic [ref=e272]: Enter open
    - generic [ref=e273]: ⌘R rescan
    - generic [ref=e274]: ⌘⇧D theme
    - generic [ref=e275]: ⌘B inspector
    - generic [ref=e276]: Space play
    - generic [ref=e277]: ← → step
    - generic [ref=e278]: T toggle view
    - generic [ref=e279]: / search
    - generic [ref=e280]: 1 sessions, 1 live
```

# Test source

```ts
  135 |     const strip = page.getByTestId('sub-agent-roster-strip');
  136 |     await expect(strip).toBeVisible();
  137 |     const cards = strip.getByTestId('role-card');
  138 |     await expect(cards).toHaveCount(5);
  139 |     const roles = await cards.evaluateAll((els) =>
  140 |       els.map((el) => (el as HTMLElement).getAttribute('data-role')),
  141 |     );
  142 |     expect(roles).toEqual(['pm', 'designer', 'dev', 'qa', 'reviewer']);
  143 | 
  144 |     const states = await cards.evaluateAll((els) =>
  145 |       els.map((el) => (el as HTMLElement).getAttribute('data-state')),
  146 |     );
  147 |     for (const st of states) {
  148 |       expect(['idle', 'active', 'recently-finished', 'error']).toContain(st || '');
  149 |     }
  150 |   });
  151 | 
  152 |   test('AC11: zero subagents → all 5 cards idle, no dominant empty hero', async ({ page }) => {
  153 |     await gotoScenario(page, 'empty');
  154 |     const cards = page.getByTestId('role-card');
  155 |     const states = await cards.evaluateAll((els) =>
  156 |       els.map((el) => (el as HTMLElement).getAttribute('data-state')),
  157 |     );
  158 |     expect(states).toEqual(['idle', 'idle', 'idle', 'idle', 'idle']);
  159 |   });
  160 | 
  161 |   test('AC12: an active subagent lights up its role card', async ({ page }) => {
  162 |     await gotoScenario(page, 'single-active');
  163 |     const dev = page.locator('[data-testid="role-card"][data-role="dev"]');
  164 |     await expect(dev).toHaveAttribute('data-state', 'active');
  165 |     // Other roles still idle (no PM/Designer/QA/Reviewer subagents in this scenario).
  166 |     for (const role of ['pm', 'designer', 'qa', 'reviewer']) {
  167 |       const c = page.locator(`[data-testid="role-card"][data-role="${role}"]`);
  168 |       await expect(c).toHaveAttribute('data-state', 'idle');
  169 |     }
  170 |   });
  171 | 
  172 |   test('AC14: ×N badge appears for multi-active role (capped at ×9+)', async ({ page }) => {
  173 |     await gotoScenario(page, 'mixed');
  174 |     const dev = page.locator('[data-testid="role-card"][data-role="dev"]');
  175 |     await expect(dev).toHaveAttribute('data-state', 'active');
  176 |     const badge = dev.getByTestId('role-card-count-badge');
  177 |     await expect(badge).toBeVisible();
  178 |     const txt = (await badge.textContent()) || '';
  179 |     // Mixed scenario has 3 dev instances → ×3 (under cap).
  180 |     expect(txt).toMatch(/×3/);
  181 |     // Cap rule: badge format is ×N where N ≤ 9 or "×9+".
  182 |     expect(txt).toMatch(/×(\d|9\+)/);
  183 |   });
  184 | 
  185 |   test('AC13: recently-finished card shows finished state', async ({ page }) => {
  186 |     await gotoScenario(page, 'mixed');
  187 |     // QA returned 10 s ago (within 30 s cool-down).
  188 |     const qa = page.locator('[data-testid="role-card"][data-role="qa"]');
  189 |     await expect(qa).toHaveAttribute('data-state', 'recently-finished');
  190 |     await expect(qa.locator('.role-card-footer')).toContainText(/finished/i);
  191 |   });
  192 | 
  193 |   test('error state surfaces failed: <summary> body', async ({ page }) => {
  194 |     await gotoScenario(page, 'mixed');
  195 |     const rev = page.locator('[data-testid="role-card"][data-role="reviewer"]');
  196 |     await expect(rev).toHaveAttribute('data-state', 'error');
  197 |     await expect(rev.locator('.role-card-error')).toContainText(/failed:/i);
  198 |   });
  199 | 
  200 |   test('880px viewport: roster wraps gracefully, no horizontal scroll', async ({ page }) => {
  201 |     await page.setViewportSize({ width: 880, height: 900 });
  202 |     await gotoScenario(page, 'mixed');
  203 |     const strip = page.getByTestId('sub-agent-roster-strip');
  204 |     await expect(strip).toBeVisible();
  205 |     // No horizontal page scroll — the strip is allowed to wrap to multiple rows
  206 |     // (per design at content-width < 720 px container query) but must never
  207 |     // force the page to scroll horizontally.
  208 |     const docOverflow = await page.evaluate(
  209 |       () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  210 |     );
  211 |     expect(docOverflow).toBe(false);
  212 |     // And the strip itself fits in its parent.
  213 |     const stripBox = await strip.boundingBox();
  214 |     expect(stripBox!.width).toBeLessThanOrEqual(880);
  215 |   });
  216 | 
  217 |   test('region role + aria-label for the strip', async ({ page }) => {
  218 |     await gotoScenario(page, 'mixed');
  219 |     const strip = page.getByTestId('sub-agent-roster-strip');
  220 |     await expect(strip).toHaveAttribute('role', 'region');
  221 |     await expect(strip).toHaveAttribute('aria-label', /agent roster/i);
  222 |   });
  223 | });
  224 | 
  225 | // ──────────────────────────────────────────────────────────────────────────
  226 | // Coexistence + above-the-fold
  227 | // ──────────────────────────────────────────────────────────────────────────
  228 | 
  229 | test.describe('Coexistence and AC17 above-the-fold', () => {
  230 |   test('AC16: SubAgentCardList still renders dynamic cards below roster', async ({ page }) => {
  231 |     await gotoScenario(page, 'mixed');
  232 |     const roster = page.getByTestId('sub-agent-roster-strip');
  233 |     const cards = page.getByTestId('agent-detail-cards');
  234 |     await expect(roster).toBeVisible();
> 235 |     await expect(cards).toBeVisible();
      |                         ^ Error: expect(locator).toBeVisible() failed
  236 |     // Roster appears before card list in document order.
  237 |     const cmp = await page.evaluate(() => {
  238 |       const r = document.querySelector('[data-testid="sub-agent-roster-strip"]')!;
  239 |       const c = document.querySelector('[data-testid="agent-detail-cards"]')!;
  240 |       return r.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING;
  241 |     });
  242 |     expect(cmp).toBeTruthy();
  243 |   });
  244 | 
  245 |   test('AC17: at 1440×900 the block + first roster card are above the fold', async ({ page }) => {
  246 |     await page.setViewportSize({ width: 1440, height: 900 });
  247 |     await gotoScenario(page, 'mixed');
  248 |     const block = page.getByTestId('current-action-block');
  249 |     const firstCard = page.getByTestId('role-card').first();
  250 |     const blockBox = await block.boundingBox();
  251 |     const cardBox = await firstCard.boundingBox();
  252 |     expect(blockBox!.y + blockBox!.height).toBeLessThan(900);
  253 |     expect(cardBox!.y + cardBox!.height).toBeLessThan(900);
  254 |   });
  255 | });
  256 | 
  257 | // ──────────────────────────────────────────────────────────────────────────
  258 | // Hero screenshots (always captured)
  259 | // ──────────────────────────────────────────────────────────────────────────
  260 | 
  261 | test.describe('Hero shots', () => {
  262 |   test('hero 01: mixed-states roster + current-action — full above-the-fold', async ({ page }) => {
  263 |     await page.setViewportSize({ width: 1440, height: 900 });
  264 |     await gotoScenario(page, 'mixed');
  265 |     await expect(page.getByTestId('current-action-block')).toBeVisible();
  266 |     await expect(page.getByTestId('sub-agent-roster-strip')).toBeVisible();
  267 |     await page.screenshot({ path: path.join(SHOTS, '01-mixed-above-fold.png'), fullPage: false });
  268 |   });
  269 | 
  270 |   test('hero 02: empty state — block + idle roster', async ({ page }) => {
  271 |     await page.setViewportSize({ width: 1440, height: 900 });
  272 |     await gotoScenario(page, 'empty');
  273 |     await page.getByTestId('current-action-block').screenshot({
  274 |       path: path.join(SHOTS, '02-current-action-empty.png'),
  275 |     });
  276 |     await page.getByTestId('sub-agent-roster-strip').screenshot({
  277 |       path: path.join(SHOTS, '03-roster-all-idle.png'),
  278 |     });
  279 |   });
  280 | 
  281 |   test('hero 03: single-active dev card', async ({ page }) => {
  282 |     await page.setViewportSize({ width: 1440, height: 900 });
  283 |     await gotoScenario(page, 'single-active');
  284 |     await page.getByTestId('sub-agent-roster-strip').screenshot({
  285 |       path: path.join(SHOTS, '04-roster-one-active-dev.png'),
  286 |     });
  287 |     await page.getByTestId('current-action-block').screenshot({
  288 |       path: path.join(SHOTS, '05-current-action-bash.png'),
  289 |     });
  290 |   });
  291 | 
  292 |   test('hero 04: mixed roster zoom (×3 dev badge + qa cool-down + reviewer error)', async ({ page }) => {
  293 |     await page.setViewportSize({ width: 1440, height: 900 });
  294 |     await gotoScenario(page, 'mixed');
  295 |     await page.getByTestId('sub-agent-roster-strip').screenshot({
  296 |       path: path.join(SHOTS, '06-roster-mixed-states-zoom.png'),
  297 |     });
  298 |   });
  299 | 
  300 |   test('hero 05: 880px narrow wrap', async ({ page }) => {
  301 |     await page.setViewportSize({ width: 880, height: 900 });
  302 |     await gotoScenario(page, 'mixed');
  303 |     await page.getByTestId('sub-agent-roster-strip').screenshot({
  304 |       path: path.join(SHOTS, '07-roster-narrow-880px.png'),
  305 |     });
  306 |   });
  307 | 
  308 |   test('demo video: empty → mixed', async ({ page }) => {
  309 |     await page.setViewportSize({ width: 1440, height: 900 });
  310 |     await gotoScenario(page, 'empty');
  311 |     await page.waitForTimeout(800);
  312 |     await page.goto('/?scenario=single-active&mode=replay');
  313 |     await expect(page.getByTestId('current-action-block')).toBeVisible({ timeout: 6000 });
  314 |     await page.waitForTimeout(800);
  315 |     await page.goto('/?scenario=mixed&mode=replay');
  316 |     await expect(page.getByTestId('current-action-block')).toBeVisible({ timeout: 6000 });
  317 |     await page.waitForTimeout(1200);
  318 |   });
  319 | });
  320 | 
```