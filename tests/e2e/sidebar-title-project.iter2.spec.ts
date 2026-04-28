import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * sidebar-title-project iter-2 e2e — Bug-X2 fix verification.
 * Title↔project collision suppressed; AC-23 regression smoke; iter-2 reshoots.
 *
 * Note on auto-hydration: App.tsx default-selects the first session and the
 * Replay-default mode immediately hydrates its frames into the store, so by
 * the time the page settles, row 0's title has already upgraded from cwd
 * basename to first user message. Tests below account for this.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-sidebar-projects.js');
const SHOTS_DIR = path.resolve(
  __dirname,
  '../../docs/features/sidebar-title-project/screenshots',
);
const VIDS_DIR = path.resolve(
  __dirname,
  '../../docs/features/sidebar-title-project/videos',
);
fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(VIDS_DIR, { recursive: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
});

test.describe('iter-2 Bug-X2: title↔project collision suppressed', () => {
  test('un-hydrated cwd-source titles that collide show "(no preview)"', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    // After auto-select+hydrate of row 0:
    //   row 0 → user-message title (no collision)
    //   rows 1, 2 → cwd "agent-viz" → collide → suppressed
    //   row 3 → disambig "src" vs "agent-viz/src" → no collision
    //   row 4 → cwd "Private" → collide → suppressed
    //   row 5 → no cwd → falls to id source → no collision
    // Expected suppressed count: 3.
    const suppressed = page.locator(
      '[data-testid="session-row-title"][data-title-collision="suppressed"]',
    );
    await expect(suppressed).toHaveCount(3);
    const n = await suppressed.count();
    for (let i = 0; i < n; i++) {
      await expect(suppressed.nth(i)).toHaveText('(no preview)');
      await expect(suppressed.nth(i)).toHaveAttribute(
        'title',
        'No first-user-message preview yet',
      );
    }
  });

  test('placeholder is muted (italic + tertiary text)', async ({ page }) => {
    await page.goto('/');
    const suppressed = page
      .locator('[data-testid="session-row-title"][data-title-collision="suppressed"]')
      .first();
    await expect(suppressed).toBeVisible();
    const style = await suppressed.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, fontStyle: cs.fontStyle };
    });
    expect(style.fontStyle).toBe('italic');
    const project = page.getByTestId('session-row-project').first();
    const projectColor = await project.evaluate((el) => getComputedStyle(el).color);
    expect(style.color).not.toBe(projectColor);
  });

  test('no row renders identical strings in title and project lines', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    const rows = page.getByTestId('session-row');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const t = (await rows.nth(i).getByTestId('session-row-title').innerText()).trim();
      const p = (await rows.nth(i).getByTestId('session-row-project').innerText()).trim();
      expect(t, `row ${i}: title "${t}" must not equal project "${p}"`).not.toBe(p);
    }
  });

  test('parent-disambig row keeps a real title (basename "src" ≠ "agent-viz/src")', async ({ page }) => {
    await page.goto('/');
    const disambigRow = page.getByTestId('session-row').filter({
      has: page.locator('[data-project-source="parent-disambig"]'),
    });
    await expect(disambigRow).toHaveCount(1);
    const title = disambigRow.getByTestId('session-row-title');
    expect(await title.getAttribute('data-title-collision')).toBeNull();
    await expect(title).not.toHaveText('(no preview)');
  });

  test('clicking a placeholder row upgrades its title to first-user-message', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    await rows.first().waitFor();
    // Row 1 is un-hydrated at first paint (auto-select picked row 0).
    const targetTitle = rows.nth(1).getByTestId('session-row-title');
    await expect(targetTitle).toHaveText('(no preview)');
    await rows.nth(1).click();
    await expect(targetTitle).toHaveText('Refactor the sidebar selectors module.', {
      timeout: 5000,
    });
    expect(await targetTitle.getAttribute('data-title-collision')).toBeNull();
    expect(await targetTitle.getAttribute('data-title-source')).toBe('user-message');
  });
});

test.describe('iter-2 AC-23 regression: other panes unaffected', () => {
  test('Replay → Overview swap renders cleanly; sidebar layout intact', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/');
    await page.getByTestId('session-row').first().click();
    await page.locator('button[title^="Overview"]').click();
    await page.waitForTimeout(500);
    const rows = page.getByTestId('session-row');
    await expect(rows).toHaveCount(6);
    const box = await rows.first().boundingBox();
    expect(box?.height).toBe(72);
    // Filter mock-IPC artifacts (the test fixture stubs `plugin:event|unlisten`
    // without per-handler dispatch, which makes Tauri's JS API throw on
    // unmount). These are not iter-2 regressions.
    const meaningful = errors.filter(
      (e) =>
        !e.includes('HTMLCanvasElement') &&
        !e.toLowerCase().includes('hmr') &&
        !e.includes('vite') &&
        !e.includes('unregisterListener'),
    );
    expect(meaningful).toEqual([]);
  });
});

test.describe('iter-2 hero re-shoots', () => {
  test('iter2-01 sidebar dark — placeholder + hydrated mix', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(700);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'iter2-01-mixed-titles-dark.png'),
      fullPage: false,
    });
  });

  test('iter2-02 sidebar light — placeholder + hydrated mix', async ({ page }) => {
    await page.goto('/');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(700);
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'iter2-02-mixed-titles-light.png'),
      fullPage: false,
    });
  });

  test('iter2-03 sidebar close-up dark', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(700);
    await page.locator('.session-list-scroller').first().screenshot({
      path: path.join(SHOTS_DIR, 'iter2-03-sidebar-close-up.png'),
    });
  });

  test('iter2-04 selected hydrated row close-up', async ({ page }) => {
    await page.goto('/');
    const row = page.getByTestId('session-row').nth(2);
    await row.click();
    await expect(row.getByTestId('session-row-title')).not.toHaveText('(no preview)', {
      timeout: 5000,
    });
    await row.screenshot({ path: path.join(SHOTS_DIR, 'iter2-04-selected-hydrated-row.png') });
  });

  test('iter2-05 placeholder vs hydrated single-row crops', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    await rows.first().waitFor();
    // Row 1 is still un-hydrated.
    await rows.nth(1).screenshot({
      path: path.join(SHOTS_DIR, 'iter2-05a-placeholder-row.png'),
    });
    await rows.nth(1).click();
    await expect(rows.nth(1).getByTestId('session-row-title')).not.toHaveText(
      '(no preview)',
      { timeout: 5000 },
    );
    await rows.nth(1).screenshot({
      path: path.join(SHOTS_DIR, 'iter2-05b-hydrated-row.png'),
    });
  });

  test('iter2-demo video: scroll + select + watch titles upgrade', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    const rows = page.getByTestId('session-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).click();
      await page.waitForTimeout(500);
    }
    await page.locator('.session-list-scroller').first().evaluate((el) => el.scrollBy(0, 80));
    await page.waitForTimeout(300);
    await page.locator('.session-list-scroller').first().evaluate((el) => el.scrollBy(0, -80));
    await page.waitForTimeout(400);
  });
});
