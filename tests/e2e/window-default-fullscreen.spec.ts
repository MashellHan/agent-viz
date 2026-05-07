/**
 * window-default-fullscreen e2e — verifies the maximized-on-launch + proportional
 * three-column defaults shipped in iter-1.
 *
 * Acceptance criteria covered (see 00-spec.md):
 *   AC4               — Tauri config key `maximized: true`.
 *   AC5/AC6/AC7/AC8   — Inspector default = clamp(560, 0.42 × availWidth, 1100)
 *                        at 1920 / 1440 / 2560 / 5120 simulated screen widths.
 *   AC9               — Pre-existing localStorage value still wins.
 *   AC11              — Sidebar reads var(--sidebar-w) = 240 px regardless of viewport.
 *   AC10              — `tauri.conf.json` minWidth = 1280, minHeight = 700.
 *   AC14/AC15         — Sidebar pixel width holds across viewport sizes
 *                        (sides fixed, middle absorbs delta).
 *   AC17              — No "jumpy resnap": sidebar pixel width identical at three viewports.
 *   AC22              — No new localStorage keys (only `agent-viz.*`).
 *
 * Real-Tauri-shell evidence (AC1/AC2/AC3/AC18/AC19) is captured by the QA Lead's
 * manual launch + screencapture flow, not by Playwright. See 04-qa-report.md.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
const FEAT = path.resolve(__dirname, '../../docs/features/window-default-fullscreen');
const SHOTS_DIR = path.resolve(FEAT, 'screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
});

/**
 * Override `window.screen.availWidth/availHeight` BEFORE app code runs so the
 * proportional first-paint default uses the value we want to test against.
 * Also clears localStorage so the proportional path is taken (vs honoring a
 * persisted value from a previous test run on the same dev server).
 */
async function withScreen(page: Page, availWidth: number, availHeight = 1080) {
  await page.addInitScript(({ w, h }) => {
    try {
      Object.defineProperty(window.screen, 'availWidth', { configurable: true, get: () => w });
      Object.defineProperty(window.screen, 'availHeight', { configurable: true, get: () => h });
      Object.defineProperty(window.screen, 'width', { configurable: true, get: () => w });
      Object.defineProperty(window.screen, 'height', { configurable: true, get: () => h });
    } catch {
      /* some browsers freeze the screen object — best effort */
    }
    try {
      localStorage.removeItem('agent-viz.inspector.width');
      localStorage.removeItem('agent-viz.inspector.collapsed');
    } catch {
      /* ignore */
    }
  }, { w: availWidth, h: availHeight });
  await page.addInitScript({ path: MOCK_PATH });
}

async function pixelWidth(page: Page, selector: string): Promise<number> {
  return page.locator(selector).first().evaluate(
    (el) => parseFloat(getComputedStyle(el as HTMLElement).width),
  );
}

// ─── AC4: tauri.conf.json maximized + minWidth/minHeight ──────────────────
test.describe('window-default-fullscreen — Tauri config (AC4, AC10)', () => {
  test('AC4: tauri.conf.json declares maximized: true', () => {
    const conf = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, '../../src-tauri/tauri.conf.json'),
        'utf8',
      ),
    );
    const win = conf.app.windows[0];
    expect(win.maximized).toBe(true);
  });

  test('AC10: tauri.conf.json minWidth = 1280, minHeight = 700', () => {
    const conf = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, '../../src-tauri/tauri.conf.json'),
        'utf8',
      ),
    );
    const win = conf.app.windows[0];
    // Designer overrode PM's 1100 → 1280 (see 02-design.md "Min-width interaction").
    expect(win.minWidth).toBe(1280);
    expect(win.minHeight).toBe(700);
  });
});

// ─── AC5–AC8: Inspector proportional default at common screen sizes ──────
test.describe('window-default-fullscreen — inspector proportional default (AC5–AC8)', () => {
  test('AC5: 1920 px screen → inspector default ≈ 806 px', async ({ page }) => {
    await withScreen(page, 1920, 1080);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    // clamp(560, 0.42 * 1920, 1100) = 806
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    expect(w).toBeGreaterThanOrEqual(800);
    expect(w).toBeLessThanOrEqual(812);
    await page.screenshot({
      path: path.join(SHOTS_DIR, '02-fhd-1920x1080-three-column.png'),
      fullPage: false,
    });
  });

  test('AC6: 1440 px screen → inspector default = 605 px (just above 560 floor)', async ({ page }) => {
    await withScreen(page, 1440, 900);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    expect(w).toBeGreaterThanOrEqual(601);
    expect(w).toBeLessThanOrEqual(609);
    await page.screenshot({
      path: path.join(SHOTS_DIR, '03-mbp14-1440x900-three-column.png'),
      fullPage: false,
    });
  });

  test('AC7: 2560 px screen → inspector default = 1075 px (approaching ceiling)', async ({ page }) => {
    await withScreen(page, 2560, 1440);
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    expect(w).toBeGreaterThanOrEqual(1071);
    expect(w).toBeLessThanOrEqual(1079);
    await page.screenshot({
      path: path.join(SHOTS_DIR, '04-qhd-2560x1440-three-column.png'),
      fullPage: false,
    });
  });

  test('AC8: 5120 px screen → inspector default = 1100 (ceiling clamp)', async ({ page }) => {
    await withScreen(page, 5120, 2880);
    // Playwright max-viewport is sane around 4K; 2880 would exceed common limits.
    // We only need the math (driven by availWidth, not viewport) to clamp.
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    expect(w).toBe(1100);
  });

  test('floor: 1280 px screen → inspector clamps to 560 floor', async ({ page }) => {
    await withScreen(page, 1280, 800);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    // 0.42 * 1280 = 537.6 → clamps up to 560.
    expect(w).toBe(560);
  });
});

// ─── AC9: pre-existing localStorage value wins ────────────────────────────
test.describe('window-default-fullscreen — localStorage precedence (AC9)', () => {
  test('AC9: persisted agent-viz.inspector.width overrides proportional default', async ({ page }) => {
    await page.addInitScript(({ w }) => {
      try {
        Object.defineProperty(window.screen, 'availWidth', { configurable: true, get: () => w });
      } catch { /* ignore */ }
      try {
        // Persist a value that is NOT what proportional math would yield (806 at 1920).
        localStorage.setItem('agent-viz.inspector.width', '720');
      } catch { /* ignore */ }
    }, { w: 1920 });
    await page.addInitScript({ path: MOCK_PATH });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    const w = await pixelWidth(page, '[data-testid="inspector"]');
    // Persisted 720 wins over proportional 806.
    expect(w).toBe(720);
  });
});

// ─── AC11/AC14/AC15/AC17: sidebar fixed, middle absorbs delta ─────────────
test.describe('window-default-fullscreen — sidebar fixed + middle flex (AC11, AC14, AC15, AC17)', () => {
  test('AC11: --sidebar-w resolves to 240px on :root', async ({ page }) => {
    await withScreen(page, 1920, 1080);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.locator('.app')).toBeVisible({ timeout: 5000 });
    const cssVar = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w').trim());
    expect(cssVar).toBe('240px');
  });

  test('AC11: .left-pane computed width = 240 px regardless of viewport', async ({ page }) => {
    for (const w of [1440, 1920, 2400]) {
      await page.context().clearCookies();
      const newPage = await page.context().newPage();
      await withScreen(newPage, w, 1080);
      await newPage.setViewportSize({ width: w, height: 900 });
      await newPage.goto('/');
      await expect(newPage.locator('.left-pane')).toBeVisible({ timeout: 5000 });
      const sidebarW = await pixelWidth(newPage, '.left-pane');
      expect.soft(sidebarW, `sidebar should be 240 at viewport ${w}`).toBe(240);
      await newPage.close();
    }
  });

  test('AC14/AC15/AC17: sidebar identical at viewports 1300/1600/2400; middle absorbs delta', async ({ browser }) => {
    const widths = [1300, 1600, 2400];
    const sidebarWidths: number[] = [];
    const inspectorWidths: number[] = [];
    const middleWidths: number[] = [];

    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
      const p = await ctx.newPage();
      await withScreen(p, w, 1080);
      await p.goto('/');
      await expect(p.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
      sidebarWidths.push(await pixelWidth(p, '.left-pane'));
      inspectorWidths.push(await pixelWidth(p, '[data-testid="inspector"]'));
      middleWidths.push(await pixelWidth(p, '.center-pane'));
      await ctx.close();
    }
    // Sidebar pixel-stable across all three.
    expect(sidebarWidths[0]).toBe(240);
    expect(sidebarWidths[1]).toBe(240);
    expect(sidebarWidths[2]).toBe(240);
    // Inspector + sidebar are fixed → middle absorbs the viewport delta.
    // Δviewport from 1300 → 1600 = 300; middle should grow by ≈ 300 minus inspector growth.
    const dViewport = widths[1] - widths[0];
    const dInspector = inspectorWidths[1] - inspectorWidths[0];
    const dMiddle = middleWidths[1] - middleWidths[0];
    expect(Math.abs(dMiddle - (dViewport - dInspector))).toBeLessThanOrEqual(4);
  });
});

// ─── AC22: no new localStorage keys ───────────────────────────────────────
test.describe('window-default-fullscreen — localStorage hygiene (AC22)', () => {
  test('AC22: only known agent-viz.* keys are written', async ({ page }) => {
    await withScreen(page, 1920, 1080);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    // Trigger an inspector resize so width is persisted.
    const handle = page.getByTestId('inspector-resize');
    if (await handle.count()) {
      const box = await handle.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x - 30, box.y + box.height / 2, { steps: 6 });
        await page.mouse.up();
      }
    }
    const keys = await page.evaluate(() => Object.keys(localStorage));
    // AC22: this feature must not add any NEW localStorage key. All keys
    // written by the app live under the `agent-viz.*` namespace; verify
    // (a) the namespace is unchanged and (b) the inspector.width key (the
    // one this feature touches the read-side of) is still present.
    for (const k of keys) {
      expect(k.startsWith('agent-viz.')).toBe(true);
    }
    expect(keys).toContain('agent-viz.inspector.width');
  });
});

// ─── Hero showcase (AC18 web-shell supplement) ────────────────────────────
test.describe('window-default-fullscreen — hero showcase', () => {
  test('hero-1: maximized 1920x1080 (web shell)', async ({ page }) => {
    await withScreen(page, 1920, 1080);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'hero-1-web-1920x1080.png'),
      fullPage: false,
    });
  });

  test('hero-2: 2400x1350 wide-display (web shell)', async ({ page }) => {
    await withScreen(page, 2400, 1350);
    await page.setViewportSize({ width: 2400, height: 1350 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'hero-2-web-2400x1350.png'),
      fullPage: false,
    });
  });

  test('hero-3: 1440x900 MBP14 (web shell)', async ({ page }) => {
    await withScreen(page, 1440, 900);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'hero-3-web-1440x900.png'),
      fullPage: false,
    });
  });
});

// ─── Launch + resize flow (video evidence for AC19 web-shell supplement) ──
test.describe('window-default-fullscreen — launch + resize flow', () => {
  test('flow: launch maximized → drag inspector → narrow viewport', async ({ page }) => {
    await withScreen(page, 1920, 1080);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await expect(page.getByTestId('inspector')).toBeVisible({ timeout: 5000 });
    // Linger so the video shows the maximized first paint clearly.
    await page.waitForTimeout(700);
    // Drag inspector handle ~150 px to the left → wider inspector.
    const handle = page.getByTestId('inspector-resize');
    if (await handle.count()) {
      const box = await handle.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x - 150, box.y + box.height / 2, { steps: 12 });
        await page.mouse.up();
      }
    }
    await page.waitForTimeout(500);
    // Drag-resize the OS window narrower (sidebar + inspector hold; middle absorbs).
    await page.setViewportSize({ width: 1500, height: 900 });
    await page.waitForTimeout(700);
    // Confirm sidebar stayed at 240 across the resize.
    const sidebarW = await pixelWidth(page, '.left-pane');
    expect(sidebarW).toBe(240);
  });
});
