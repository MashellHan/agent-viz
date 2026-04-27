import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');

test('probe: GraphView dimensions and node count', async ({ page }) => {
  page.on('console', (msg) => console.log('[browser]', msg.type(), msg.text()));
  await page.addInitScript({ path: MOCK_PATH });
  await page.goto('/?mode=replay');
  await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
  // Toggle to Graph view via T shortcut.
  await page.keyboard.press('t');
  await page.waitForSelector('[data-testid=graph-view]', { timeout: 5000 });

  // Wait a bit for layout / RF mount.
  await page.waitForTimeout(800);

  const probe = await page.evaluate(() => {
    const gv = document.querySelector('[data-testid=graph-view]') as HTMLElement | null;
    const rfRoot = document.querySelector('.react-flow') as HTMLElement | null;
    const rfPane = document.querySelector('.react-flow__pane') as HTMLElement | null;
    const rfViewport = document.querySelector('.react-flow__viewport') as HTMLElement | null;
    const replayCanvas = document.querySelector('.replay-canvas') as HTMLElement | null;
    const minimap = document.querySelector('.react-flow__minimap') as HTMLElement | null;
    const minimapSvg = document.querySelector('.react-flow__minimap svg') as SVGElement | null;
    const mask = document.querySelector('.react-flow__minimap-mask') as SVGPathElement | null;
    const nodes = document.querySelectorAll('.react-flow__node');
    const edges = document.querySelectorAll('.react-flow__edge');
    function rect(el: Element | null) {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        w: r.width, h: r.height, x: r.x, y: r.y,
        bg: cs.backgroundColor,
        fill: cs.fill,
      };
    }
    return {
      singlePass: gv?.dataset.singlePass,
      graphView: rect(gv),
      rfRoot: rect(rfRoot),
      rfPane: rect(rfPane),
      rfViewport: rect(rfViewport),
      replayCanvas: rect(replayCanvas),
      minimap: rect(minimap),
      minimapSvg: minimapSvg ? { ...rect(minimapSvg), classList: minimapSvg.parentElement?.className } : null,
      maskFillAttr: mask?.getAttribute('fill'),
      maskFill: mask ? getComputedStyle(mask).fill : null,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      firstNodeRect: nodes[0] ? rect(nodes[0]) : null,
    };
  });
  console.log('PROBE:', JSON.stringify(probe, null, 2));
  await page.screenshot({ path: 'tests/e2e/results/graph-probe.png', fullPage: false });
  // Also crop just the minimap area for high-detail visual verification.
  const mm = await page.locator('.react-flow__minimap').boundingBox();
  if (mm) {
    await page.screenshot({
      path: 'tests/e2e/results/minimap-zoom.png',
      clip: { x: mm.x - 4, y: mm.y - 4, width: mm.width + 8, height: mm.height + 8 },
    });
  }
});
