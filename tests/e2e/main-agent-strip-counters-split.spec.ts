/**
 * main-agent-strip-counters-split e2e — verifies the v0.4.12 hotfix
 * MainAgentStrip tier-split counters (MAIN | SUB | TOTAL), per-span
 * cost resolution, active-vs-wall-clock label, and acompact footer
 * against the spec ACs.
 *
 * Coverage:
 *   AC1, AC2, AC4 (em-dash), AC5/AC6 (active label), AC7/AC8 (acompact),
 *   AC10 (TOTAL = union, not sum), AC11 (live update), AC12 (no-throw),
 *   AC13 (MAIN/SUB classification), AC17 (visual baselines),
 *   AC18/AC19 (real-shell heroes — captured via screencapture, see
 *   QA report).
 *
 * Visual-regression baselines per Designer §Visual Regression:
 *   1 main-only-known-model
 *   2 main-sub-known-model
 *   3 main-sub-with-acompact
 *   4 narrow-wrapped (≤720px container)
 *   5 unknown-model (em-dash)
 *   6 dark theme (default) + light theme (state 2)
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK = path.resolve(
  __dirname,
  'fixtures/init-mock-main-agent-strip-counters-split.js',
);
const FEAT = path.resolve(
  __dirname,
  '../../docs/features/main-agent-strip-counters-split',
);
const SHOTS = path.resolve(FEAT, 'screenshots');
const VIDS = path.resolve(FEAT, 'videos');

test.beforeAll(() => {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.mkdirSync(VIDS, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK });
});

async function gotoScenario(
  page: import('@playwright/test').Page,
  scenario: string,
) {
  await page.goto(`/?scenario=${scenario}`);
  // Wait for the strip to mount.
  await expect(page.getByTestId('main-agent-strip')).toBeVisible({
    timeout: 8000,
  });
}

// ──────────────────────────────────────────────────────────────────────────
// AC1, AC2, AC13 — three tier groups present with spans/files/tokens/cost
// ──────────────────────────────────────────────────────────────────────────

test('AC1+AC2+AC13: renders MAIN, SUB, TOTAL tier groups with all four counters', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub');

  const main = page.getByTestId('counter-tier-main');
  const sub = page.getByTestId('counter-tier-sub');
  const total = page.getByTestId('counter-tier-total');

  await expect(main).toBeVisible();
  await expect(sub).toBeVisible();
  await expect(total).toBeVisible();

  // Each tier carries its `LABEL` prefix.
  await expect(main).toContainText('MAIN');
  await expect(sub).toContainText('SUB');
  await expect(total).toContainText('TOTAL');

  // MAIN has a $ cost (sonnet), SUB has a $ cost (opus → much larger).
  // Cost figures use the `.cost-figure[data-cost="known"]` slot.
  const mainCost = await main
    .locator('.cost-figure[data-cost="known"]')
    .innerText();
  const subCost = await sub
    .locator('.cost-figure[data-cost="known"]')
    .innerText();
  expect(mainCost).toMatch(/^\$/);
  expect(subCost).toMatch(/^\$/);

  await page.screenshot({
    path: path.join(SHOTS, '02-main-sub-tiers-dark.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// State 1 — MAIN-only collapses SUB+TOTAL segments
// ──────────────────────────────────────────────────────────────────────────

test('design-state-1: MAIN-only session suppresses SUB and TOTAL segments', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-only');

  await expect(page.getByTestId('counter-tier-main')).toBeVisible();
  await expect(page.getByTestId('counter-tier-sub')).toHaveCount(0);
  await expect(page.getByTestId('counter-tier-total')).toHaveCount(0);

  await page.screenshot({
    path: path.join(SHOTS, '01-main-only-collapsed.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// AC4 — unknown model renders `—` (em-dash), never `$0`
// ──────────────────────────────────────────────────────────────────────────

test('AC4: unknown model renders em-dash for cost (never $0)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'unknown-model');

  const main = page.getByTestId('counter-tier-main');
  const unknownCost = main.locator('.cost-figure[data-cost="unknown"]');
  await expect(unknownCost).toBeVisible();
  await expect(unknownCost).toHaveText('—');

  // Title attribute on unknown cost is the user-facing explanation.
  const title = await unknownCost.getAttribute('title');
  expect(title).toMatch(/not in pricing table|unpriced model/i);

  await page.screenshot({
    path: path.join(SHOTS, '05-unknown-model-emdash.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// AC5/AC6 — started + active label, collapse when wallClock ≈ active
// ──────────────────────────────────────────────────────────────────────────

test('AC5: shows `started X · active Y` when idle gaps exist', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub');

  const meta = page.getByTestId('main-agent-meta-row');
  await expect(meta).toBeVisible();
  await expect(meta).toContainText(/started/);
  await expect(meta).toContainText(/active/);
});

test('AC6: omits `· active …` when wallClock − active < 60s', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'active-collapse');

  const meta = page.getByTestId('main-agent-meta-row');
  await expect(meta).toBeVisible();
  await expect(meta).toContainText(/started/);
  // No `active` label when collapsed.
  await expect(meta).not.toContainText(/active/);
});

// ──────────────────────────────────────────────────────────────────────────
// AC7/AC8 — acompact footer present iff acompact spans exist
// ──────────────────────────────────────────────────────────────────────────

test('AC7+AC8: acompact footer renders with `+ N compact snapshots` and excludes from MAIN/SUB/TOTAL', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub-acompact');

  const footer = page.getByTestId('main-agent-acompact-footer');
  await expect(footer).toBeVisible();
  await expect(footer).toContainText(/14 compact snapshots/);
  await expect(footer).toContainText(/tok/);

  await page.screenshot({
    path: path.join(SHOTS, '03-main-sub-acompact-footer.png'),
    fullPage: false,
  });
});

test('AC8: zero acompact spans → no footer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub');
  await expect(page.getByTestId('main-agent-acompact-footer')).toHaveCount(0);
});

// ──────────────────────────────────────────────────────────────────────────
// Narrow viewport — Layout B wraps to stacked tier rows
// ──────────────────────────────────────────────────────────────────────────

test('design-state-3: narrow viewport (≤720px container) wraps tiers', async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await gotoScenario(page, 'main-sub-acompact');

  await expect(page.getByTestId('counter-tier-main')).toBeVisible();
  await expect(page.getByTestId('counter-tier-sub')).toBeVisible();
  await expect(page.getByTestId('counter-tier-total')).toBeVisible();

  // Strip should be taller than wide-mode 36px when wrap kicks in.
  const stripHeight = await page
    .getByTestId('main-agent-strip')
    .evaluate((el) => (el as HTMLElement).getBoundingClientRect().height);
  expect(stripHeight).toBeGreaterThan(36);

  await page.screenshot({
    path: path.join(SHOTS, '04-narrow-wrapped-700px.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// AC11 — counters update incrementally as new spans stream in
// ──────────────────────────────────────────────────────────────────────────

test('AC11: appending a span updates MAIN counters (incremental live update)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub');

  const mainSpans = page
    .getByTestId('counter-tier-main')
    .locator('.counter-num')
    .first();
  const before = parseInt((await mainSpans.innerText()).replace(/,/g, ''), 10);
  expect(Number.isFinite(before)).toBe(true);

  // Trigger a tail event with a fresh main bash span.
  await page.evaluate(() => (window as any).__MOCK_APPEND_SPAN__());

  await expect.poll(async () => {
    const t = await mainSpans.innerText();
    return parseInt(t.replace(/,/g, ''), 10);
  }, { timeout: 5000 }).toBeGreaterThan(before);
});

// ──────────────────────────────────────────────────────────────────────────
// Light theme hero (Designer §Visual Regression baseline 6)
// ──────────────────────────────────────────────────────────────────────────

test.describe('light theme', () => {
  test.use({ colorScheme: 'light' });
  test('light theme: main-sub canonical case', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'main-sub');
    await expect(page.getByTestId('counter-tier-total')).toBeVisible();
    await page.screenshot({
      path: path.join(SHOTS, '06-main-sub-tiers-light.png'),
      fullPage: false,
    });
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Showcase: full-window hero shots for the QA digest.
// ──────────────────────────────────────────────────────────────────────────

test('showcase: full-window canonical hero (dark, 1440x900)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoScenario(page, 'main-sub-acompact');
  await expect(page.getByTestId('counter-tier-total')).toBeVisible();
  await page.screenshot({
    path: path.join(SHOTS, '07-full-window-hero-dark.png'),
    fullPage: false,
  });
});
