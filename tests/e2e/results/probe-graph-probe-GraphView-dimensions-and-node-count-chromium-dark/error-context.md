# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: probe-graph.spec.ts >> probe: GraphView dimensions and node count
- Location: tests/e2e/probe-graph.spec.ts:8:1

# Error details

```
TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
Call log:
  - waiting for locator('[data-testid=replay-shell]') to be visible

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
        - generic [ref=e65]:
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e66]: Refactor the jq lexer to be allocation-free, please.
          - generic "session active" [ref=e67]:
            - generic [ref=e68]: ACTIVE
        - generic [ref=e69]:
          - generic [ref=e70]: /Users/dev/code/jq-rewrite
          - text: · feat/jq-v2
      - button "MAIN AGENT" [ref=e71] [cursor=pointer]:
        - generic [ref=e72]:
          - generic [ref=e73]: MAIN AGENT
          - generic "main agent active" [ref=e74]:
            - generic [ref=e75]: ACTIVE
        - generic [ref=e78]:
          - generic [ref=e79]:
            - generic [ref=e80]: "19"
            - generic [ref=e81]: spans
          - generic [ref=e82]: ·
          - generic [ref=e83]:
            - generic [ref=e84]: "2"
            - generic [ref=e85]: files
          - generic [ref=e86]: ·
          - generic [ref=e87]:
            - generic [ref=e88]: "0"
            - generic [ref=e89]: tok
          - generic [ref=e90]: ·
          - generic [ref=e91]:
            - generic [ref=e92]: started
            - generic [ref=e93]: 5m ago
        - 'status "Now: HOOK, PreToolUse, 20s ago" [ref=e94]':
          - generic [ref=e95]:
            - img [ref=e96]
            - generic [ref=e100]: HOOK
            - generic [ref=e101]: 20s ago
          - paragraph [ref=e102]: PreToolUse
      - region "SUB-AGENTS" [ref=e103]:
        - generic [ref=e105]: SUB-AGENTS
        - group "sub-agent status filter" [ref=e106]:
          - generic [ref=e107]:
            - tablist "Sub-agent status filter" [ref=e108]:
              - tab "Active 0 sub-agents" [selected] [ref=e109]:
                - generic [ref=e110]: Active
                - generic [ref=e111]: "0"
                - generic [ref=e112]: 0 sub-agents
              - tab "All 1 sub-agent" [ref=e113] [cursor=pointer]:
                - generic [ref=e114]: All
                - generic [ref=e115]: "1"
                - generic [ref=e116]: 1 sub-agent
              - tab "Done 1 sub-agent" [ref=e117] [cursor=pointer]:
                - generic [ref=e118]: Done
                - generic [ref=e119]: "1"
                - generic [ref=e120]: 1 sub-agent
              - tab "Failed 0 sub-agents" [disabled] [ref=e121]:
                - generic [ref=e122]: Failed
                - generic [ref=e123]: "0"
                - generic [ref=e124]: 0 sub-agents
            - generic [ref=e125]: 1 total
        - region "Agent roster" [ref=e126]:
          - status "pm, idle" [ref=e127]:
            - generic [ref=e130]: PM
            - generic [ref=e132]: —
            - generic [ref=e133]: —
          - status "designer, idle" [ref=e134]:
            - generic [ref=e137]: DESIGNER
            - generic [ref=e139]: —
            - generic [ref=e140]: —
          - status "dev, recently-finished, RETURN ok" [ref=e141]:
            - generic [ref=e144]: DEV
            - generic [ref=e145]:
              - img [ref=e146]
              - generic [ref=e150]: RETURN
              - generic [ref=e151]: → ok
            - generic [ref=e152]: finished 24s ago
          - status "qa, idle" [ref=e153]:
            - generic [ref=e156]: QA
            - generic [ref=e158]: —
            - generic [ref=e159]: —
          - status "reviewer, idle" [ref=e160]:
            - generic [ref=e163]: REVIEWER
            - generic [ref=e165]: —
            - generic [ref=e166]: —
        - generic [ref=e167]: No sub-agents are active right now. Switch to All or Done to review history.
      - region "Files touched" [ref=e168]:
        - generic [ref=e169]:
          - generic [ref=e170]: FILES TOUCHED
          - generic [ref=e171]: (2)
        - list [ref=e172]:
          - listitem [ref=e173]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e174]
            - generic [ref=e176]: write
            - generic [ref=e177]: 23s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e178] [cursor=pointer]: ↗
          - listitem [ref=e179]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e180]
            - generic [ref=e182]: edit
            - generic [ref=e183]: 24s ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e184] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e185]:
        - generic [ref=e187]: main
        - generic [ref=e208]: "111111"
  - complementary [ref=e211]:
    - complementary "Inspector" [ref=e212]:
      - separator "Resize inspector" [ref=e213]
      - generic [ref=e215]:
        - generic [ref=e216]:
          - heading "Inspector" [level=2] [ref=e217]
          - navigation "Breadcrumb" [ref=e218]:
            - generic [ref=e219]: jq-rewrite
          - button "Collapse inspector" [ref=e220] [cursor=pointer]:
            - img [ref=e221]
        - generic [ref=e223]: Auto-following · step 1
      - generic [ref=e224]:
        - generic [ref=e225]:
          - img [ref=e226]
          - generic [ref=e229]: USER
          - generic [ref=e230]: step 1 / 19
          - generic [ref=e231]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e232]
        - generic [ref=e233]: 4:53:38 PM · +00:00
      - generic [ref=e235]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e236]:
        - generic [ref=e237]: ACTIONS
        - generic [ref=e238]:
          - button "Copy text" [ref=e239] [cursor=pointer]:
            - generic [ref=e240]: 📋
            - generic [ref=e241]: Copy text
          - button "Previous step" [disabled] [ref=e242] [cursor=pointer]: ◀
          - button "Next step" [ref=e243] [cursor=pointer]: ▶
      - generic [ref=e244]:
        - generic [ref=e245]: CONTEXT
        - generic [ref=e246]:
          - generic [ref=e247]:
            - generic [ref=e248]: ◀
            - generic [ref=e249]: no prev step
          - generic [ref=e250]:
            - generic [ref=e251]: ▶
            - generic [ref=e252]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e253]
  - contentinfo [ref=e254]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e255]:
      - generic [ref=e256]: "Selection: USER"
      - generic [ref=e257]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e258]: ↑↓ navigate
    - generic [ref=e259]: Enter open
    - generic [ref=e260]: ⌘R rescan
    - generic [ref=e261]: ⌘⇧D theme
    - generic [ref=e262]: ⌘B inspector
    - generic [ref=e263]: Space play
    - generic [ref=e264]: ← → step
    - generic [ref=e265]: T toggle view
    - generic [ref=e266]: / search
    - generic [ref=e267]: 5 sessions, 2 live
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import path from 'node:path';
  3  | import { fileURLToPath } from 'node:url';
  4  | 
  5  | const __dirname = path.dirname(fileURLToPath(import.meta.url));
  6  | const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
  7  | 
  8  | test('probe: GraphView dimensions and node count', async ({ page }) => {
  9  |   page.on('console', (msg) => console.log('[browser]', msg.type(), msg.text()));
  10 |   await page.addInitScript({ path: MOCK_PATH });
  11 |   await page.goto('/?mode=replay');
> 12 |   await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
     |              ^ TimeoutError: page.waitForSelector: Timeout 5000ms exceeded.
  13 |   // Toggle to Graph view via T shortcut.
  14 |   await page.keyboard.press('t');
  15 |   await page.waitForSelector('[data-testid=graph-view]', { timeout: 5000 });
  16 | 
  17 |   // Wait a bit for layout / RF mount.
  18 |   await page.waitForTimeout(800);
  19 | 
  20 |   const probe = await page.evaluate(() => {
  21 |     const gv = document.querySelector('[data-testid=graph-view]') as HTMLElement | null;
  22 |     const rfRoot = document.querySelector('.react-flow') as HTMLElement | null;
  23 |     const rfPane = document.querySelector('.react-flow__pane') as HTMLElement | null;
  24 |     const rfViewport = document.querySelector('.react-flow__viewport') as HTMLElement | null;
  25 |     const replayCanvas = document.querySelector('.replay-canvas') as HTMLElement | null;
  26 |     const minimap = document.querySelector('.react-flow__minimap') as HTMLElement | null;
  27 |     const minimapSvg = document.querySelector('.react-flow__minimap svg') as SVGElement | null;
  28 |     const mask = document.querySelector('.react-flow__minimap-mask') as SVGPathElement | null;
  29 |     const nodes = document.querySelectorAll('.react-flow__node');
  30 |     const edges = document.querySelectorAll('.react-flow__edge');
  31 |     function rect(el: Element | null) {
  32 |       if (!el) return null;
  33 |       const r = el.getBoundingClientRect();
  34 |       const cs = getComputedStyle(el);
  35 |       return {
  36 |         w: r.width, h: r.height, x: r.x, y: r.y,
  37 |         bg: cs.backgroundColor,
  38 |         fill: cs.fill,
  39 |       };
  40 |     }
  41 |     return {
  42 |       singlePass: gv?.dataset.singlePass,
  43 |       graphView: rect(gv),
  44 |       rfRoot: rect(rfRoot),
  45 |       rfPane: rect(rfPane),
  46 |       rfViewport: rect(rfViewport),
  47 |       replayCanvas: rect(replayCanvas),
  48 |       minimap: rect(minimap),
  49 |       minimapSvg: minimapSvg ? { ...rect(minimapSvg), classList: minimapSvg.parentElement?.className } : null,
  50 |       maskFillAttr: mask?.getAttribute('fill'),
  51 |       maskFill: mask ? getComputedStyle(mask).fill : null,
  52 |       nodeCount: nodes.length,
  53 |       edgeCount: edges.length,
  54 |       firstNodeRect: nodes[0] ? rect(nodes[0]) : null,
  55 |     };
  56 |   });
  57 |   console.log('PROBE:', JSON.stringify(probe, null, 2));
  58 |   await page.screenshot({ path: 'tests/e2e/results/graph-probe.png', fullPage: false });
  59 |   // Also crop just the minimap area for high-detail visual verification.
  60 |   const mm = await page.locator('.react-flow__minimap').boundingBox();
  61 |   if (mm) {
  62 |     await page.screenshot({
  63 |       path: 'tests/e2e/results/minimap-zoom.png',
  64 |       clip: { x: mm.x - 4, y: mm.y - 4, width: mm.width + 8, height: mm.height + 8 },
  65 |     });
  66 |   }
  67 | });
  68 | 
```