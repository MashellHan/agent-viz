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
      - tab "Active" [selected] [ref=e9] [cursor=pointer]:
        - generic [ref=e10]: Active
        - generic [ref=e11]: "2"
      - tab "Idle" [ref=e12] [cursor=pointer]:
        - generic [ref=e13]: Idle
        - generic [ref=e14]: "2"
      - tab "Ended" [ref=e15] [cursor=pointer]:
        - generic [ref=e16]: Ended
        - generic [ref=e17]: "1"
    - listbox "Sessions" [ref=e19]:
      - option "session live Refactor the jq lexer to be allocation-free, please. cc jq-rewrite /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago" [selected] [ref=e20] [cursor=pointer]:
        - generic [ref=e21]:
          - generic "session live" [ref=e22]:
            - generic [ref=e24]: LIVE
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e25]: Refactor the jq lexer to be allocation-free, please.
          - 'generic "source: claude-code" [ref=e26]': cc
        - generic "/Users/dev/code/jq-rewrite" [ref=e27]: jq-rewrite
        - generic [ref=e28]: /Users/dev/code/jq-rewrite · feat/jq-v2 · 19 spans · 3s ago
      - option "session live (no preview) cc brand-new /Users/dev/work/brand-new · 0 spans · 1s ago" [ref=e29] [cursor=pointer]:
        - generic [ref=e30]:
          - generic "session live" [ref=e31]:
            - generic [ref=e33]: LIVE
          - generic "No first-user-message preview yet" [ref=e34]: (no preview)
          - 'generic "source: claude-code" [ref=e35]': cc
        - generic "/Users/dev/work/brand-new" [ref=e36]: brand-new
        - generic [ref=e37]: /Users/dev/work/brand-new · 0 spans · 1s ago
  - main [ref=e38]:
    - generic [ref=e39]:
      - button "Flow" [ref=e40] [cursor=pointer]
      - button "Overview" [ref=e41] [cursor=pointer]
    - generic [ref=e42]:
      - generic [ref=e43]:
        - generic [ref=e44]:
          - generic "Refactor the jq lexer to be allocation-free, please. — From first user message" [ref=e45]: Refactor the jq lexer to be allocation-free, please.
          - generic "session active" [ref=e46]:
            - generic [ref=e47]: ACTIVE
        - generic [ref=e48]:
          - generic [ref=e49]: /Users/dev/code/jq-rewrite
          - text: · feat/jq-v2
      - generic [ref=e50]:
        - generic [ref=e51]:
          - generic [ref=e52]: MAIN AGENT
          - generic "main agent active" [ref=e53]:
            - generic [ref=e54]: ACTIVE
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e55]
      - group "sub-agent status filter" [ref=e56]:
        - generic [ref=e57]: SUB-AGENTS
        - generic [ref=e58]:
          - button "0 active" [ref=e59] [cursor=pointer]:
            - generic [ref=e61]: 0 active
          - button "1 done" [ref=e62] [cursor=pointer]:
            - generic [ref=e64]: 1 done
          - button "0 failed" [ref=e65] [cursor=pointer]:
            - generic [ref=e67]: 0 failed
          - button "0 stuck" [ref=e68] [cursor=pointer]:
            - generic [ref=e70]: 0 stuck
        - generic [ref=e71]: 1 total
      - article "sub-agent Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e74]:
        - generic [ref=e75]:
          - generic [ref=e77]: DONE
          - generic [ref=e78]: dev
          - generic [ref=e79]: 4m 49s ago
        - generic "Implement zero-copy lexer for jq using &str slices and document the lifetime sto…" [ref=e80]
        - generic [ref=e81]: Implement zero-copy lexer for jq using &str slices and document the lifetime story.
        - button "Open in Replay →" [ref=e83] [cursor=pointer]
      - region "Files touched" [ref=e84]:
        - generic [ref=e85]:
          - generic [ref=e86]: FILES TOUCHED
          - generic [ref=e87]: (2)
        - list [ref=e88]:
          - listitem [ref=e89]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs" [ref=e90]
            - generic [ref=e92]: write
            - generic [ref=e93]: 4m ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer/zero_copy.rs in Finder" [ref=e94] [cursor=pointer]: ↗
          - listitem [ref=e95]:
            - generic "/Users/dev/code/jq-rewrite/src/lexer.rs" [ref=e96]
            - generic [ref=e98]: edit
            - generic [ref=e99]: 4m ago
            - button "Reveal /Users/dev/code/jq-rewrite/src/lexer.rs in Finder" [ref=e100] [cursor=pointer]: ↗
      - img "Activity over the last minute" [ref=e101]:
        - generic [ref=e103]: main
  - complementary [ref=e105]:
    - complementary "Inspector" [ref=e106]:
      - separator [ref=e107]
      - generic [ref=e108]:
        - generic [ref=e109]:
          - heading "Inspector" [level=2] [ref=e110]
          - navigation "Breadcrumb" [ref=e111]:
            - generic [ref=e112]: jq-rewrite
          - button "Collapse inspector" [ref=e113] [cursor=pointer]:
            - img [ref=e114]
        - generic [ref=e116]: Auto-following · step 1
      - generic [ref=e117]:
        - generic [ref=e118]:
          - img [ref=e119]
          - generic [ref=e122]: USER
          - generic [ref=e123]: step 1 / 19
          - generic [ref=e124]: +0:00
        - generic "Refactor the jq lexer to be allocation-free, please." [ref=e125]
        - generic [ref=e126]: 6:40:37 PM · +00:00
      - generic [ref=e128]: Refactor the jq lexer to be allocation-free, please.
      - generic [ref=e129]:
        - generic [ref=e130]: ACTIONS
        - generic [ref=e131]:
          - button "Copy text" [ref=e132] [cursor=pointer]:
            - generic [ref=e133]: 📋
            - generic [ref=e134]: Copy text
          - button "Previous step" [disabled] [ref=e135] [cursor=pointer]: ◀
          - button "Next step" [ref=e136] [cursor=pointer]: ▶
      - generic [ref=e137]:
        - generic [ref=e138]: CONTEXT
        - generic [ref=e139]:
          - generic [ref=e140]:
            - generic [ref=e141]: ◀
            - generic [ref=e142]: no prev step
          - generic [ref=e143]:
            - generic [ref=e144]: ▶
            - generic [ref=e145]: ASSISTANT
            - generic "I'll start by reading the existing lexer" [ref=e146]
  - contentinfo [ref=e147]:
    - generic "Refactor the jq lexer to be allocation-free, please." [ref=e148]:
      - generic [ref=e149]: "Selection: USER"
      - generic [ref=e150]: · "Refactor the jq lexer to be allocation-free, please."
    - generic [ref=e151]: ↑↓ navigate
    - generic [ref=e152]: Enter open
    - generic [ref=e153]: ⌘R rescan
    - generic [ref=e154]: ⌘⇧D theme
    - generic [ref=e155]: ⌘B inspector
    - generic [ref=e156]: Space play
    - generic [ref=e157]: ← → step
    - generic [ref=e158]: T toggle view
    - generic [ref=e159]: / search
    - generic [ref=e160]: 5 sessions, 2 live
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