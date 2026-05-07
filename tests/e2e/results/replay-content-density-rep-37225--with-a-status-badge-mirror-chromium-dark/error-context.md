# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: replay-content-density.spec.ts >> replay-content-density — B1/B2/B3 >> B3 AC16/AC17/AC18/AC19: each rendered sub-agent card opens a non-blank inspector with a status badge mirror
- Location: tests/e2e/replay-content-density.spec.ts:110:3

# Error details

```
Error: expect(received).toBeGreaterThanOrEqual(expected)

Expected: >= 6
Received:    2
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
      - option "session live agent-viz cc Build the replay-content-density hotfix end to end. /Users/dev/workspace/agent-viz · main · 60 spans · 1s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/workspace/agent-viz" [ref=e23]: agent-viz
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Build the replay-content-density hotfix end to end. — From first user message" [ref=e25]: Build the replay-content-density hotfix end to end.
        - generic [ref=e26]: /Users/dev/workspace/agent-viz · main · 60 spans · 1s ago
  - main [ref=e27]:
    - generic [ref=e28]:
      - button "Flow" [ref=e29] [cursor=pointer]
      - button "Replay" [ref=e30] [cursor=pointer]
      - button "Overview" [ref=e31] [cursor=pointer]
    - generic [ref=e32]:
      - generic [ref=e33]:
        - generic [ref=e34]:
          - generic "Build the replay-content-density hotfix end to end. — From first user message" [ref=e35]: Build the replay-content-density hotfix end to end.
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
            - generic [ref=e49]: "28"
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
            - generic [ref=e62]: 10m ago
        - 'status "Now: READ, …s/dev/workspace/agent-viz/src/styles/tokens.css, just now via dev" [ref=e63]':
          - generic [ref=e64]:
            - img [ref=e65]
            - generic [ref=e68]: READ
            - generic [ref=e69]: just now
          - paragraph [ref=e70]: …s/dev/workspace/agent-viz/src/styles/tokens.css
          - paragraph [ref=e71]: via dev →
      - region "SUB-AGENTS" [ref=e72]:
        - generic [ref=e74]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e75]:
          - generic [ref=e76]:
            - tablist "Sub-agent status filter" [ref=e77]:
              - tab "Active 2 sub-agents" [selected] [ref=e78]:
                - generic [ref=e79]: Active
                - generic [ref=e80]: "2"
                - generic [ref=e81]: 2 sub-agents
              - tab "All 12 sub-agents" [ref=e82] [cursor=pointer]:
                - generic [ref=e83]: All
                - generic [ref=e84]: "12"
                - generic [ref=e85]: 12 sub-agents
              - tab "Done 0 sub-agents" [disabled] [ref=e86]:
                - generic [ref=e87]: Done
                - generic [ref=e88]: "0"
                - generic [ref=e89]: 0 sub-agents
              - tab "Failed 10 sub-agents" [ref=e90] [cursor=pointer]:
                - generic [ref=e91]: Failed
                - generic [ref=e92]: "10"
                - generic [ref=e93]: 10 sub-agents
            - generic [ref=e94]: 12 total
        - region "Agent roster" [ref=e95]:
          - status "pm, idle" [ref=e96]:
            - generic [ref=e99]: PM
            - generic [ref=e101]: —
            - generic [ref=e102]: —
          - status "designer, idle" [ref=e103]:
            - generic [ref=e106]: DESIGNER
            - generic [ref=e108]: —
            - generic [ref=e109]: —
          - button "dev, active, READ …s/dev/workspace/agent-viz/src/styles/tokens.css" [ref=e110] [cursor=pointer]:
            - generic [ref=e113]: DEV
            - generic [ref=e114]:
              - img [ref=e115]
              - generic [ref=e118]: READ
              - generic [ref=e119]: → …s/dev/workspace/agent-viz/src/styles/tokens.css
            - generic [ref=e120]: just now
          - status "qa, idle" [ref=e121]:
            - generic [ref=e124]: QA
            - generic [ref=e126]: —
            - generic [ref=e127]: —
          - status "reviewer, idle" [ref=e128]:
            - generic [ref=e131]: REVIEWER
            - generic [ref=e133]: —
            - generic [ref=e134]: —
          - status "other, active, BASH bun test --reporter=verbose tests/e2e" [ref=e135]:
            - generic [ref=e136]:
              - generic [ref=e138]: OTHER
              - generic [ref=e139]: ×9+
            - generic [ref=e140]:
              - img [ref=e141]
              - generic [ref=e143]: BASH
              - generic [ref=e144]: → bun test --reporter=verbose tests/e2e
            - generic [ref=e145]: 20s ago
        - tabpanel [ref=e146]:
          - article "sub-agent Investigate flakes" [ref=e147] [cursor=pointer]:
            - generic [ref=e148]:
              - generic [ref=e149]: SUB AGENT
              - generic [ref=e151]: ACTIVE
              - generic [ref=e152]: general-purpose
              - generic [ref=e153]: 20s ago
            - generic "Investigate flakes" [ref=e154]
            - generic [ref=e155]: Investigate why bun test flakes intermittently.
            - button "Open in Replay →" [ref=e157]
          - article "sub-agent Refactor please" [ref=e158] [cursor=pointer]:
            - generic [ref=e159]:
              - generic [ref=e160]: SUB AGENT
              - generic [ref=e162]: ACTIVE
              - generic [ref=e163]: dev
              - generic [ref=e164]: 3s ago
            - generic "Refactor please" [ref=e165]
            - generic [ref=e166]: Refactor CurrentActionBlock to support drilled state.
            - button "Open in Replay →" [ref=e168]
      - region "Files touched" [ref=e169]:
        - generic [ref=e170]:
          - generic [ref=e171]: FILES TOUCHED
          - generic [ref=e172]: (0)
        - generic [ref=e173]: No files touched yet.
      - img "Activity over the last minute" [ref=e174]:
        - generic [ref=e176]: main
        - generic [ref=e180]: aaaaaa
        - generic [ref=e185]: bbbbbb
  - complementary [ref=e188]:
    - complementary "Inspector" [ref=e189]:
      - separator "Resize inspector" [ref=e190]
      - generic [ref=e192]:
        - generic [ref=e193]:
          - heading "Inspector" [level=2] [ref=e194]
          - navigation "Breadcrumb" [ref=e195]:
            - generic [ref=e196]: agent-viz
          - button "Collapse inspector" [ref=e197] [cursor=pointer]:
            - img [ref=e198]
        - generic [ref=e200]: Auto-following · step 1
      - generic [ref=e201]:
        - generic [ref=e202]:
          - img [ref=e203]
          - generic [ref=e206]: USER
          - generic [ref=e207]: step 1 / 28
          - generic [ref=e208]: +0:00
        - generic "Build the replay-content-density hotfix end to end." [ref=e209]
        - generic [ref=e210]: 6:01:02 PM · +00:00
      - generic [ref=e212]: Build the replay-content-density hotfix end to end.
      - generic [ref=e213]:
        - generic [ref=e214]: ACTIONS
        - generic [ref=e215]:
          - button "Copy text" [ref=e216] [cursor=pointer]:
            - generic [ref=e217]: 📋
            - generic [ref=e218]: Copy text
          - button "Previous step" [disabled] [ref=e219] [cursor=pointer]: ◀
          - button "Next step" [ref=e220] [cursor=pointer]: ▶
      - generic [ref=e221]:
        - generic [ref=e222]: CONTEXT
        - generic [ref=e223]:
          - generic [ref=e224]:
            - generic [ref=e225]: ◀
            - generic [ref=e226]: no prev step
          - generic [ref=e227]:
            - generic [ref=e228]: ▶
            - generic [ref=e229]: ASSISTANT
            - generic "Dispatching research + dev sub-agents." [ref=e230]
  - contentinfo [ref=e231]:
    - generic "Build the replay-content-density hotfix end to end." [ref=e232]:
      - generic [ref=e233]: "Selection: USER"
      - generic [ref=e234]: · "Build the replay-content-density hotfix end to end."
    - generic [ref=e235]: ↑↓ navigate
    - generic [ref=e236]: Enter open
    - generic [ref=e237]: ⌘R rescan
    - generic [ref=e238]: ⌘⇧D theme
    - generic [ref=e239]: ⌘B inspector
    - generic [ref=e240]: Space play
    - generic [ref=e241]: ← → step
    - generic [ref=e242]: T toggle view
    - generic [ref=e243]: / search
    - generic [ref=e244]: 1 sessions, 1 live
```

# Test source

```ts
  21  | test.beforeAll(() => {
  22  |   fs.mkdirSync(SHOTS_DIR, { recursive: true });
  23  |   fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  24  | });
  25  | 
  26  | test.beforeEach(async ({ page }) => {
  27  |   await page.addInitScript({ path: MOCK_PATH });
  28  | });
  29  | 
  30  | test.describe('replay-content-density — B1/B2/B3', () => {
  31  |   test('mounts AgentDetail with the parent session selected', async ({ page }) => {
  32  |     await page.setViewportSize({ width: 1600, height: 900 });
  33  |     await page.goto('/');
  34  |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  35  |   });
  36  | 
  37  |   test('B1 AC1/AC4: CurrentActionBlock NEVER renders the literal string "subagent"', async ({ page }) => {
  38  |     await page.setViewportSize({ width: 1600, height: 900 });
  39  |     await page.goto('/');
  40  |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  41  |     await page.waitForTimeout(300);
  42  | 
  43  |     const block = page.getByTestId('current-action-block');
  44  |     await expect(block).toBeVisible();
  45  |     const summary = page.getByTestId('current-action-summary');
  46  |     await expect(summary).toBeVisible();
  47  |     const text = (await summary.textContent())?.trim() ?? '';
  48  |     expect(text.toLowerCase()).not.toBe('subagent');
  49  | 
  50  |     const state = await block.getAttribute('data-state');
  51  |     expect(state).not.toBe('parent-empty');
  52  |     expect(['parent-own', 'parent-drilled', 'parent-dispatch-terminated']).toContain(state);
  53  | 
  54  |     await page.screenshot({
  55  |       path: path.join(SHOTS_DIR, '01-current-action-block-not-literal-subagent.png'),
  56  |       fullPage: false,
  57  |     });
  58  |   });
  59  | 
  60  |   test('B2 AC9: OTHER aggregator card appears at right end when non-canonical sub-agents exist', async ({ page }) => {
  61  |     await page.setViewportSize({ width: 1600, height: 900 });
  62  |     await page.goto('/');
  63  |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  64  |     await page.waitForTimeout(300);
  65  | 
  66  |     const strip = page.getByTestId('sub-agent-roster-strip');
  67  |     await expect(strip).toBeVisible();
  68  | 
  69  |     const cards = strip.getByTestId('role-card');
  70  |     await expect.poll(async () => cards.count(), { timeout: 5000 }).toBeGreaterThanOrEqual(6);
  71  | 
  72  |     const allRoles = await cards.evaluateAll((els) =>
  73  |       els.map((el) => el.getAttribute('data-role')),
  74  |     );
  75  |     expect(allRoles[allRoles.length - 1]).toBe('__other__');
  76  | 
  77  |     await page.screenshot({
  78  |       path: path.join(SHOTS_DIR, '02-roster-strip-with-OTHER-card.png'),
  79  |       fullPage: false,
  80  |       clip: { x: 0, y: 100, width: 1280, height: 280 },
  81  |     });
  82  |   });
  83  | 
  84  |   test('B2 AC7/AC8: at least one role card renders state=active and a populated body', async ({ page }) => {
  85  |     await page.setViewportSize({ width: 1600, height: 900 });
  86  |     await page.goto('/');
  87  |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  88  |     await page.waitForTimeout(500);
  89  | 
  90  |     const strip = page.getByTestId('sub-agent-roster-strip');
  91  |     await expect(strip).toBeVisible();
  92  | 
  93  |     const activeCards = strip.locator('[data-testid="role-card"][data-state="active"]');
  94  |     await expect.poll(async () => activeCards.count(), { timeout: 5000 }).toBeGreaterThanOrEqual(1);
  95  |   });
  96  | 
  97  |   test('B3 AC13/AC14: clicking a sub-agent card opens the inspector', async ({ page }) => {
  98  |     await page.setViewportSize({ width: 1100, height: 900 });
  99  |     await page.goto('/');
  100 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  101 |     await page.waitForTimeout(300);
  102 | 
  103 |     const cards = page.getByTestId('sub-agent-card');
  104 |     expect(await cards.count()).toBeGreaterThan(0);
  105 | 
  106 |     await cards.first().click();
  107 |     await expect(page.getByTestId('agent-conversation')).toBeVisible({ timeout: 3000 });
  108 |   });
  109 | 
  110 |   test('B3 AC16/AC17/AC18/AC19: each rendered sub-agent card opens a non-blank inspector with a status badge mirror', async ({ page }) => {
  111 |     await page.setViewportSize({ width: 1600, height: 900 });
  112 |     await page.goto('/');
  113 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  114 |     await page.waitForTimeout(300);
  115 | 
  116 |     // Iterate however many cards the (possibly virtualized) DOM realises.
  117 |     // We click each, verify Inspector populates, and account for the badge
  118 |     // mirror on every empty-state.
  119 |     const cardLocator = page.getByTestId('sub-agent-card');
  120 |     const initialCount = await cardLocator.count();
> 121 |     expect(initialCount).toBeGreaterThanOrEqual(6);
      |                          ^ Error: expect(received).toBeGreaterThanOrEqual(expected)
  122 | 
  123 |     let everBlank = 0;
  124 |     let withBadge = 0;
  125 |     let withTranscript = 0;
  126 | 
  127 |     for (let i = 0; i < initialCount; i++) {
  128 |       const card = cardLocator.nth(i);
  129 |       // Re-resolve count each iteration (virtualizer may re-render).
  130 |       if ((await card.count()) === 0) continue;
  131 |       await card.scrollIntoViewIfNeeded();
  132 |       await card.click();
  133 | 
  134 |       const convo = page.getByTestId('agent-conversation');
  135 |       await expect(convo).toBeVisible({ timeout: 3000 });
  136 |       await page.waitForTimeout(180);
  137 | 
  138 |       const empty = page.getByTestId('agent-convo-empty');
  139 |       const emptyCount = await empty.count();
  140 |       const scroll = page.getByTestId('agent-convo-scroll');
  141 |       const scrollVisible = await scroll.isVisible().catch(() => false);
  142 | 
  143 |       if (emptyCount === 0 && !scrollVisible) {
  144 |         everBlank += 1;
  145 |       }
  146 |       if (emptyCount > 0) {
  147 |         const badge = page.getByTestId('agent-convo-empty-badge');
  148 |         if ((await badge.count()) > 0) withBadge += 1;
  149 |       } else if (scrollVisible) {
  150 |         withTranscript += 1;
  151 |       }
  152 |     }
  153 | 
  154 |     // Hard guarantee: every single card click produced *something* in the
  155 |     // inspector. A blank panel is a regression on inspector-agent-conversation.
  156 |     expect(everBlank).toBe(0);
  157 |     // Every empty-state we saw must have a mirrored badge (AC19), and every
  158 |     // populated transcript counts toward "non-blank inspector" too.
  159 |     expect(withBadge + withTranscript).toBe(initialCount);
  160 |   });
  161 | 
  162 |   test('B3 risk #2: card "Open in Replay" button does NOT also trigger Inspector selection (stopPropagation)', async ({ page }) => {
  163 |     await page.setViewportSize({ width: 900, height: 900 });
  164 |     await page.goto('/');
  165 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  166 |     await page.waitForTimeout(300);
  167 | 
  168 |     const card = page.getByTestId('sub-agent-card').first();
  169 |     const open = card.getByTestId('card-open-replay');
  170 |     if ((await open.count()) === 0) {
  171 |       test.info().annotations.push({ type: 'note', description: 'card-open-replay button absent in this layout; nothing to verify for stopPropagation' });
  172 |       return;
  173 |     }
  174 | 
  175 |     const beforeConvo = await page.getByTestId('agent-conversation').count();
  176 |     await open.click();
  177 |     await page.waitForTimeout(200);
  178 |     const afterConvo = await page.getByTestId('agent-conversation').count();
  179 |     // The Open button must NOT also propagate to the body's onSelect
  180 |     // (which would mount the conversation body). It should switch to Replay
  181 |     // mode (or be a no-op stopPropagation), not pin the agent.
  182 |     expect(afterConvo).toBeLessThanOrEqual(beforeConvo);
  183 |   });
  184 | 
  185 |   test('hero capture: full AgentDetail page screenshot for QA report', async ({ page }) => {
  186 |     await page.setViewportSize({ width: 1600, height: 900 });
  187 |     await page.goto('/');
  188 |     await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  189 |     await page.waitForTimeout(500);
  190 | 
  191 |     await page.screenshot({
  192 |       path: path.join(SHOTS_DIR, '00-agent-detail-overview.png'),
  193 |       fullPage: true,
  194 |     });
  195 | 
  196 |     // Capture hero of the active-card body row by scrolling to roster.
  197 |     const strip = page.getByTestId('sub-agent-roster-strip');
  198 |     await strip.scrollIntoViewIfNeeded();
  199 |     await page.screenshot({
  200 |       path: path.join(SHOTS_DIR, '02b-roster-strip-active-cards.png'),
  201 |       fullPage: false,
  202 |     });
  203 | 
  204 |     await page.getByTestId('sub-agent-card').first().click();
  205 |     await expect(page.getByTestId('agent-conversation')).toBeVisible();
  206 |     await page.waitForTimeout(400);
  207 | 
  208 |     await page.screenshot({
  209 |       path: path.join(SHOTS_DIR, '03-stuck-card-clicked-inspector-populated.png'),
  210 |       fullPage: true,
  211 |     });
  212 | 
  213 |     const empty = page.getByTestId('agent-convo-empty');
  214 |     if ((await empty.count()) > 0) {
  215 |       await empty.first().scrollIntoViewIfNeeded();
  216 |       await page.waitForTimeout(200);
  217 |       await page.screenshot({
  218 |         path: path.join(SHOTS_DIR, '04-empty-state-with-mirrored-badge.png'),
  219 |         fullPage: false,
  220 |       });
  221 |     }
```