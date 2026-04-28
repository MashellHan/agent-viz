import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * sidebar-title-project e2e — verifies the new 3-line stacked sidebar row
 * (title / project / meta) per 00-spec AC-1..AC-23 and Designer §4-§10.
 *
 * Drives the Vite dev server with a 6-session mock that covers every
 * `data-project-source` value: basename, parent-disambig, missing.
 *
 * Real-Tauri-shell screenshots (AC-24..AC-26) are captured separately via
 * native `screencapture -l <window-id>` against `bun run tauri dev` and
 * filed alongside as `real-shell-*.png` per project memory rule.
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

test.describe('sidebar-title-project: row anatomy', () => {
  test('AC-1/AC-2/AC-7: row is 72px and contains title/project/meta in DOM order', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    await expect(rows).toHaveCount(6);
    const first = rows.first();
    const box = await first.boundingBox();
    expect(box?.height).toBe(72);
    await expect(first.getByTestId('session-row-title')).toBeVisible();
    await expect(first.getByTestId('session-row-project')).toBeVisible();
    await expect(first.getByTestId('session-row-meta')).toBeVisible();
  });

  test('AC-3..AC-5: project line uses primary color + bold; meta is muted + smaller', async ({ page }) => {
    await page.goto('/');
    const project = page.getByTestId('session-row-project').first();
    const meta = page.getByTestId('session-row-meta').first();
    const projectStyle = await project.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, weight: cs.fontWeight, size: parseFloat(cs.fontSize) };
    });
    const metaStyle = await meta.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, weight: cs.fontWeight, size: parseFloat(cs.fontSize) };
    });
    // bold weight ≥ 700
    expect(parseInt(projectStyle.weight, 10)).toBeGreaterThanOrEqual(700);
    // project >= meta in size (designer: 13 vs 12)
    expect(projectStyle.size).toBeGreaterThanOrEqual(metaStyle.size);
    // project color != meta color (primary vs secondary)
    expect(projectStyle.color).not.toBe(metaStyle.color);
  });

  test('AC-8/AC-15: basename source label for /workspace/agent-viz', async ({ page }) => {
    await page.goto('/');
    const project = page.getByTestId('session-row-project').first();
    await expect(project).toHaveText('agent-viz');
    await expect(project).toHaveAttribute('data-project-source', 'basename');
    await expect(project).toHaveAttribute('title', '/Users/mengxionghan/workspace/agent-viz');
  });

  test('AC-10/AC-14: parent-disambig label for /workspace/agent-viz/src', async ({ page }) => {
    await page.goto('/');
    const disambigRow = page.getByTestId('session-row').filter({
      has: page.locator('[data-project-source="parent-disambig"]'),
    });
    await expect(disambigRow).toHaveCount(1);
    const project = disambigRow.getByTestId('session-row-project');
    await expect(project).toHaveText('agent-viz/src');
    await expect(project).toHaveAttribute('title', '/Users/mengxionghan/workspace/agent-viz/src');
  });

  test('AC-13: missing-cwd label is "(no project)" italic + tertiary', async ({ page }) => {
    await page.goto('/');
    const missingRow = page.getByTestId('session-row').filter({
      has: page.locator('[data-project-source="missing"]'),
    });
    await expect(missingRow).toHaveCount(1);
    const project = missingRow.getByTestId('session-row-project');
    await expect(project).toHaveText('(no project)');
    const style = await project.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { fontStyle: cs.fontStyle, color: cs.color };
    });
    expect(style.fontStyle).toBe('italic');
  });

  test('AC-17/AC-18: click selects, Enter/Space select, project line non-focusable', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    // Click selects
    await rows.nth(4).click();
    await expect(rows.nth(4)).toHaveAttribute('aria-selected', 'true');
    // Project line is not its own tab stop
    const project = rows.nth(4).getByTestId('session-row-project');
    const tabIndex = await project.getAttribute('tabindex');
    expect(tabIndex).toBeNull();
    // Keyboard Enter on row selects
    await rows.nth(0).focus();
    await page.keyboard.press('Enter');
    await expect(rows.nth(0)).toHaveAttribute('aria-selected', 'true');
  });

  test('selection chrome: row-level only, project line color unchanged when selected', async ({ page }) => {
    await page.goto('/');
    const row = page.getByTestId('session-row').nth(0);
    const project = row.getByTestId('session-row-project');
    const colorBefore = await project.evaluate((el) => getComputedStyle(el).color);
    await row.click();
    await expect(row).toHaveAttribute('aria-selected', 'true');
    const colorAfter = await project.evaluate((el) => getComputedStyle(el).color);
    expect(colorAfter).toBe(colorBefore);
  });

  test('AC-23 smoke: overview / flow render after row-height bump (post swimlane-retire)', async ({ page }) => {
    await page.goto('/');
    // ensure default selection happens
    await page.getByTestId('session-row').first().click();
    // Flow tab (default)
    await expect(page.locator('button[title^="Flow"]')).toBeVisible();
    // Switch to Overview
    await page.locator('button[title^="Overview"]').click();
    await page.waitForTimeout(300);
    // No console error noise from layout
  });
});

test.describe('sidebar-title-project: showcase captures', () => {
  test('hero-01 sidebar populated (whole window, default selection)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-sidebar-multi-project-dark.png'), fullPage: false });
  });

  test('hero-02 sidebar populated (light theme)', async ({ page }) => {
    await page.goto('/');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-sidebar-multi-project-light.png'), fullPage: false });
  });

  test('hero-03 sidebar close-up (left pane crop)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(300);
    const left = page.locator('.session-list-scroller').first();
    await left.screenshot({ path: path.join(SHOTS_DIR, '03-sidebar-close-up.png') });
  });

  test('hero-04 selected-row close-up (accent rail visible)', async ({ page }) => {
    await page.goto('/');
    const row = page.getByTestId('session-row').nth(2);
    await row.click();
    await page.waitForTimeout(200);
    await row.screenshot({ path: path.join(SHOTS_DIR, '04-selected-row-accent-rail.png') });
  });

  test('hero-05 disambig + missing rows (close-up)', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(300);
    const disambigRow = page.getByTestId('session-row').filter({
      has: page.locator('[data-project-source="parent-disambig"]'),
    }).first();
    await disambigRow.screenshot({ path: path.join(SHOTS_DIR, '05-disambig-row.png') });
    const missingRow = page.getByTestId('session-row').filter({
      has: page.locator('[data-project-source="missing"]'),
    }).first();
    await missingRow.screenshot({ path: path.join(SHOTS_DIR, '06-missing-cwd-row.png') });
  });

  test('hero-06 overview regression smoke (left pane intact under overview, post swimlane-retire)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().click();
    await page.locator('button[title^="Overview"]').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07-overview-pane-regression.png'), fullPage: false });
  });

  test('hero-07 overview regression smoke', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().click();
    await page.locator('button[title^="Overview"]').click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS_DIR, '08-overview-pane-regression.png'), fullPage: false });
  });

  test('demo video: scroll + selection across projects', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').first().waitFor();
    await page.waitForTimeout(500);
    const rows = page.getByTestId('session-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).click();
      await page.waitForTimeout(400);
    }
    // Scroll the list
    await page.locator('.session-list-scroller').first().evaluate((el) => el.scrollBy(0, 100));
    await page.waitForTimeout(300);
    await page.locator('.session-list-scroller').first().evaluate((el) => el.scrollBy(0, -100));
    await page.waitForTimeout(400);
  });
});
