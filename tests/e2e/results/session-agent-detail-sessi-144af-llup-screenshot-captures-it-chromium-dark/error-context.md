# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-agent-detail.spec.ts >> session-agent-detail iter-1 Pass C >> STUCK rollup chip count is non-zero and rollup screenshot captures it
- Location: tests/e2e/session-agent-detail.spec.ts:66:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('sub-agent-rollup')
Expected pattern: /Stuck/i
Received string:  "Active 11 sub-agentAll 33 sub-agentsDone 11 sub-agentFailed 11 sub-agent3 total"
Timeout: 5000ms

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for getByTestId('sub-agent-rollup')
    9 × locator resolved to <div role="group" class="sub-agent-rollup" data-testid="sub-agent-rollup" aria-label="sub-agent status filter">…</div>
      - unexpected value "Active 11 sub-agentAll 33 sub-agentsDone 11 sub-agentFailed 11 sub-agent3 total"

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
      - option "session live auth-rewrite cc Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation. /Users/dev/code/auth-rewrite · feat/oauth-v2 · 18 spans · 2s ago" [selected] [ref=e18] [cursor=pointer]:
        - generic [ref=e19]:
          - generic "session live" [ref=e20]:
            - generic [ref=e22]: LIVE
          - generic "/Users/dev/code/auth-rewrite" [ref=e23]: auth-rewrite
          - 'generic "source: claude-code" [ref=e24]': cc
        - generic "Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation. — From first user message" [ref=e25]: Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation.
        - generic [ref=e26]: /Users/dev/code/auth-rewrite · feat/oauth-v2 · 18 spans · 2s ago
  - main [ref=e27]:
    - generic [ref=e28]:
      - button "Flow" [ref=e29] [cursor=pointer]
      - button "Replay" [ref=e30] [cursor=pointer]
      - button "Overview" [ref=e31] [cursor=pointer]
    - generic [ref=e32]:
      - generic [ref=e33]:
        - generic [ref=e34]:
          - generic "Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation. — From first user message" [ref=e35]: Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation.
          - generic "session active" [ref=e36]:
            - generic [ref=e37]: ACTIVE
        - generic [ref=e38]:
          - generic [ref=e39]: /Users/dev/code/auth-rewrite
          - text: · feat/oauth-v2
      - button "MAIN AGENT" [ref=e40] [cursor=pointer]:
        - generic [ref=e41]:
          - generic [ref=e42]: MAIN AGENT
          - generic "main agent active" [ref=e43]:
            - generic [ref=e44]: ACTIVE
        - generic [ref=e47]:
          - generic [ref=e48]:
            - generic [ref=e49]: "19"
            - generic [ref=e50]: spans
          - generic [ref=e51]: ·
          - generic [ref=e52]:
            - generic [ref=e53]: "4"
            - generic [ref=e54]: files
          - generic [ref=e55]: ·
          - generic [ref=e56]:
            - generic [ref=e57]: "0"
            - generic [ref=e58]: tok
          - generic [ref=e59]: ·
          - generic [ref=e60]:
            - generic [ref=e61]: started
            - generic [ref=e62]: 12m ago
        - 'status "Now: BASH, touch CHANGELOG.md, 1m ago" [ref=e63]':
          - generic [ref=e64]:
            - img [ref=e65]
            - generic [ref=e67]: BASH
            - generic [ref=e68]: 1m ago
          - paragraph [ref=e69]: touch CHANGELOG.md
      - region "SUB-AGENTS" [ref=e70]:
        - generic [ref=e72]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e73]:
          - generic [ref=e74]:
            - tablist "Sub-agent status filter" [ref=e75]:
              - tab "Active 1 sub-agent" [selected] [ref=e76]:
                - generic [ref=e77]: Active
                - generic [ref=e78]: "1"
                - generic [ref=e79]: 1 sub-agent
              - tab "All 3 sub-agents" [ref=e80] [cursor=pointer]:
                - generic [ref=e81]: All
                - generic [ref=e82]: "3"
                - generic [ref=e83]: 3 sub-agents
              - tab "Done 1 sub-agent" [ref=e84] [cursor=pointer]:
                - generic [ref=e85]: Done
                - generic [ref=e86]: "1"
                - generic [ref=e87]: 1 sub-agent
              - tab "Failed 1 sub-agent" [ref=e88] [cursor=pointer]:
                - generic [ref=e89]: Failed
                - generic [ref=e90]: "1"
                - generic [ref=e91]: 1 sub-agent
            - generic [ref=e92]: 3 total
        - region "Agent roster" [ref=e93]:
          - status "pm, idle" [ref=e94]:
            - generic [ref=e97]: PM
            - generic [ref=e99]: —
            - generic [ref=e100]: —
          - status "designer, idle" [ref=e101]:
            - generic [ref=e104]: DESIGNER
            - generic [ref=e106]: —
            - generic [ref=e107]: —
          - status "dev, active, ASSISTANT Token exchange wired; verifying signature." [ref=e108]:
            - generic [ref=e109]:
              - generic [ref=e111]: DEV
              - generic [ref=e112]: ×2
            - generic [ref=e113]:
              - img [ref=e114]
              - generic [ref=e116]: ASSISTANT
              - generic [ref=e117]: → Token exchange wired; verifying signature.
            - generic [ref=e118]: 8s ago
          - status "qa, idle, RETURN ok" [ref=e119]:
            - generic [ref=e122]: QA
            - generic [ref=e124]: —
            - generic [ref=e125]: idle 9m ago
          - status "reviewer, idle" [ref=e126]:
            - generic [ref=e129]: REVIEWER
            - generic [ref=e131]: —
            - generic [ref=e132]: —
        - tabpanel [ref=e133]:
          - article "sub-agent Implement PKCE code-verifier and token exchange." [ref=e134] [cursor=pointer]:
            - generic [ref=e135]:
              - generic [ref=e136]: SUB AGENT
              - generic [ref=e138]: ACTIVE
              - generic [ref=e139]: dev
              - generic [ref=e140]: 8s ago
            - generic "Implement PKCE code-verifier and token exchange." [ref=e141]
            - generic [ref=e142]: Implement PKCE code-verifier generation and token-exchange flow.
            - list [ref=e143]:
              - listitem "/Users/dev/code/auth-rewrite/src/oauth/pkce.ts" [ref=e144]
              - listitem "/Users/dev/code/auth-rewrite/src/oauth/exchange.ts" [ref=e145]
            - button "Open in Replay →" [ref=e147]
      - region "Files touched" [ref=e148]:
        - generic [ref=e149]:
          - generic [ref=e150]: FILES TOUCHED
          - generic [ref=e151]: (6)
        - list [ref=e152]:
          - listitem [ref=e153]:
            - generic "src/oauth/dist" [ref=e154]
            - generic [ref=e156]: mkdir
            - generic [ref=e157]: 30s ago
            - button "Reveal src/oauth/dist in Finder" [ref=e158] [cursor=pointer]: ↗
          - listitem [ref=e159]:
            - generic "CHANGELOG.md" [ref=e160]
            - generic [ref=e162]: touch
            - generic [ref=e163]: 1m ago
            - button "Reveal CHANGELOG.md in Finder" [ref=e164] [cursor=pointer]: ↗
          - listitem [ref=e165]:
            - generic "/Users/dev/code/auth-rewrite/README.md" [ref=e166]
            - generic [ref=e168]: edit
            - generic [ref=e169]: 2m ago
            - button "Reveal /Users/dev/code/auth-rewrite/README.md in Finder" [ref=e170] [cursor=pointer]: ↗
          - listitem [ref=e171]:
            - generic "/Users/dev/code/auth-rewrite/src/oauth/exchange.ts" [ref=e172]
            - generic [ref=e174]: write
            - generic [ref=e175]: 4m ago
            - button "Reveal /Users/dev/code/auth-rewrite/src/oauth/exchange.ts in Finder" [ref=e176] [cursor=pointer]: ↗
          - listitem [ref=e177]:
            - generic "/Users/dev/code/auth-rewrite/src/oauth/pkce.ts" [ref=e178]
            - generic [ref=e180]: edit
            - generic [ref=e181]: 5m ago
            - button "Reveal /Users/dev/code/auth-rewrite/src/oauth/pkce.ts in Finder" [ref=e182] [cursor=pointer]: ↗
          - listitem [ref=e183]:
            - generic "/Users/dev/code/auth-rewrite/tests/oauth.spec.ts" [ref=e184]
            - generic [ref=e186]: write
            - generic [ref=e187]: 9m ago
            - button "Reveal /Users/dev/code/auth-rewrite/tests/oauth.spec.ts in Finder" [ref=e188] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e189]:
        - generic [ref=e191]: main
        - generic [ref=e195]: bbbbbb
  - complementary [ref=e199]:
    - complementary "Inspector" [ref=e200]:
      - separator "Resize inspector" [ref=e201]
      - generic [ref=e203]:
        - generic [ref=e204]:
          - heading "Inspector" [level=2] [ref=e205]
          - navigation "Breadcrumb" [ref=e206]:
            - generic [ref=e207]: auth-rewrite
          - button "Collapse inspector" [ref=e208] [cursor=pointer]:
            - img [ref=e209]
        - generic [ref=e211]: Auto-following · step 1
      - generic [ref=e212]:
        - generic [ref=e213]:
          - img [ref=e214]
          - generic [ref=e217]: USER
          - generic [ref=e218]: step 1 / 19
          - generic [ref=e219]: +0:00
        - generic "Migrate the auth module to OAuth 2.1 with PKCE and refresh-t" [ref=e220]
        - generic [ref=e221]: 4:51:41 PM · +00:00
      - generic [ref=e223]: Migrate the auth module to OAuth 2.1 with PKCE and refresh-token rotation.
      - generic [ref=e224]:
        - generic [ref=e225]: ACTIONS
        - generic [ref=e226]:
          - button "Copy text" [ref=e227] [cursor=pointer]:
            - generic [ref=e228]: 📋
            - generic [ref=e229]: Copy text
          - button "Previous step" [disabled] [ref=e230] [cursor=pointer]: ◀
          - button "Next step" [ref=e231] [cursor=pointer]: ▶
      - generic [ref=e232]:
        - generic [ref=e233]: CONTEXT
        - generic [ref=e234]:
          - generic [ref=e235]:
            - generic [ref=e236]: ◀
            - generic [ref=e237]: no prev step
          - generic [ref=e238]:
            - generic [ref=e239]: ▶
            - generic [ref=e240]: ASSISTANT
            - generic "I'll dispatch sub-agents to scope, imple" [ref=e241]
  - contentinfo [ref=e242]:
    - generic "Migrate the auth module to OAuth 2.1 with PKCE and refresh-t" [ref=e243]:
      - generic [ref=e244]: "Selection: USER"
      - generic [ref=e245]: · "Migrate the auth module to OAuth 2.1 with PKCE and refresh-t"
    - generic [ref=e246]: ↑↓ navigate
    - generic [ref=e247]: Enter open
    - generic [ref=e248]: ⌘R rescan
    - generic [ref=e249]: ⌘⇧D theme
    - generic [ref=e250]: ⌘B inspector
    - generic [ref=e251]: Space play
    - generic [ref=e252]: ← → step
    - generic [ref=e253]: T toggle view
    - generic [ref=e254]: / search
    - generic [ref=e255]: 1 sessions, 1 live
```

# Test source

```ts
  1   | /**
  2   |  * session-agent-detail e2e — drives the Vite dev server with a mocked Tauri
  3   |  * IPC fixture (`init-mock-agent-detail.js`) that yields one parent session
  4   |  * with three sub-agents (DONE / ACTIVE / STUCK), file edits/writes, and a
  5   |  * bash file-op so AgentDetail's full surface (header, rollup, cards,
  6   |  * FilesTouchedPanel, ActivityMiniStrip) renders.
  7   |  *
  8   |  * Tauri-shell validation is deferred to QA per the project convention
  9   |  * (see 04-qa-report.md template + memory:feedback_real_app_launch_qa).
  10  |  */
  11  | import { expect, test } from '@playwright/test';
  12  | import path from 'node:path';
  13  | import fs from 'node:fs';
  14  | import { fileURLToPath } from 'node:url';
  15  | 
  16  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  17  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-agent-detail.js');
  18  | const SHOTS_DIR = path.resolve(
  19  |   __dirname,
  20  |   '../../docs/features/session-agent-detail/screenshots',
  21  | );
  22  | 
  23  | test.beforeEach(async ({ page }) => {
  24  |   await page.addInitScript({ path: MOCK_PATH });
  25  |   fs.mkdirSync(SHOTS_DIR, { recursive: true });
  26  | });
  27  | 
  28  | test.describe('session-agent-detail iter-1 Pass C', () => {
  29  |   test('AgentDetail page renders header, rollup, cards, files panel, mini-strip', async ({ page }) => {
  30  |     await page.goto('/');
  31  | 
  32  |     // App auto-selects the first session, which mounts AgentDetail.
  33  |     const detail = page.getByTestId('agent-detail');
  34  |     await expect(detail).toBeVisible({ timeout: 5000 });
  35  | 
  36  |     // SessionHeader should derive a title from the parent's user_message.
  37  |     const header = page.locator('.session-header').first();
  38  |     await expect(header).toBeVisible();
  39  |     await expect(header).toContainText(/auth|OAuth/i);
  40  | 
  41  |     // SubAgentRollup with chip counts.
  42  |     const rollup = page.getByTestId('sub-agent-rollup');
  43  |     await expect(rollup).toBeVisible();
  44  |     await expect(rollup).toContainText(/Active|Done|Stuck/i);
  45  | 
  46  |     // ≥1 SubAgentCard.
  47  |     const cards = page.getByTestId('sub-agent-card');
  48  |     await expect(cards.first()).toBeVisible();
  49  |     expect(await cards.count()).toBeGreaterThanOrEqual(1);
  50  | 
  51  |     // FilesTouchedPanel renders (with rows or empty state).
  52  |     const filesPanel = page.getByTestId('files-touched-panel');
  53  |     await expect(filesPanel).toBeVisible();
  54  | 
  55  |     // ActivityMiniStrip pinned bottom.
  56  |     const strip = page.getByTestId('activity-mini-strip');
  57  |     await expect(strip).toBeVisible();
  58  | 
  59  |     // Hero shot 01 — full center pane in default state.
  60  |     await page.screenshot({
  61  |       path: path.join(SHOTS_DIR, '01-agent-detail-active.png'),
  62  |       fullPage: false,
  63  |     });
  64  |   });
  65  | 
  66  |   test('STUCK rollup chip count is non-zero and rollup screenshot captures it', async ({ page }) => {
  67  |     await page.goto('/');
  68  |     const rollup = page.getByTestId('sub-agent-rollup');
  69  |     await expect(rollup).toBeVisible({ timeout: 5000 });
  70  | 
  71  |     // Designer puts a per-bucket chip; one of them is the stuck bucket. The
  72  |     // exact testid varies by component (we asserted this in unit tests),
  73  |     // so just assert the rollup region contains the textual count.
> 74  |     await expect(rollup).toContainText(/Stuck/i);
      |                          ^ Error: expect(locator).toContainText(expected) failed
  75  | 
  76  |     // Hero shot 02 — rollup row close-up. Crop via element screenshot so the
  77  |     // STUCK pill is the focal point even if the page scrolled.
  78  |     const detail = page.getByTestId('agent-detail');
  79  |     await expect(detail).toBeVisible();
  80  |     await detail.screenshot({
  81  |       path: path.join(SHOTS_DIR, '02-rollup-with-stuck.png'),
  82  |     });
  83  |   });
  84  | 
  85  |   test('FilesTouchedPanel lists per-path rows and `f` focuses it', async ({ page }) => {
  86  |     await page.goto('/');
  87  |     const filesPanel = page.getByTestId('files-touched-panel');
  88  |     await expect(filesPanel).toBeVisible({ timeout: 5000 });
  89  | 
  90  |     // Either rows exist OR the empty-state is visible.
  91  |     const rows = page.getByTestId('files-touched-row');
  92  |     const empty = page.getByTestId('files-touched-empty');
  93  |     const rowCount = await rows.count();
  94  |     if (rowCount === 0) {
  95  |       await expect(empty).toBeVisible();
  96  |     } else {
  97  |       await expect(rows.first()).toBeVisible();
  98  |     }
  99  | 
  100 |     // `f` keyboard shortcut moves focus into the panel.
  101 |     await page.locator('body').click(); // ensure focus is on document, not an input
  102 |     await page.keyboard.press('f');
  103 |     await expect(filesPanel).toBeFocused();
  104 | 
  105 |     // Hero shot 03 — files panel close-up.
  106 |     await filesPanel.scrollIntoViewIfNeeded();
  107 |     await filesPanel.screenshot({
  108 |       path: path.join(SHOTS_DIR, '03-files-touched-panel.png'),
  109 |     });
  110 |   });
  111 | 
  112 |   test('Esc cascade clears sub-agent status filter, then selection', async ({ page }) => {
  113 |     await page.goto('/');
  114 |     const rollup = page.getByTestId('sub-agent-rollup');
  115 |     await expect(rollup).toBeVisible({ timeout: 5000 });
  116 | 
  117 |     // Click the Active chip to set a filter (any chip will do).
  118 |     // SubAgentRollup chips render as buttons inside the rollup region.
  119 |     const activeChip = rollup.getByRole('button').first();
  120 |     await activeChip.click();
  121 | 
  122 |     // First Esc clears the filter; AgentDetail still mounted.
  123 |     await page.keyboard.press('Escape');
  124 |     await expect(page.getByTestId('agent-detail')).toBeVisible();
  125 | 
  126 |     // Second Esc clears the selection (selectedSessionId → null);
  127 |     // App.tsx falls back to ReplayShell or empty state.
  128 |     await page.keyboard.press('Escape');
  129 |     await expect(page.getByTestId('agent-detail')).toBeHidden();
  130 |   });
  131 | });
  132 | 
```