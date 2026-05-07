/**
 * subagent-status-and-roster-fix e2e — verifies the post-fix data plane
 * across all 21 ACs (00-spec.md). UI-side coverage; the Rust parser layers
 * are covered by `src-tauri/src/session_index.rs::tests`.
 *
 * Uses the dedicated fixture (`init-mock-subagent-status-and-roster-fix.js`)
 * with three scenarios picked via `?scenario=`:
 *   - all-done       : 5 canonical roles, every dispatch returned ok=true.
 *                      Drives AC3, AC5, AC10, AC12, AC16-supporting hero shot.
 *   - mixed-failure  : 1 active + 1 done + 1 failed. Drives AC2, AC3, AC15,
 *                      AC18-style failed-state evidence.
 *   - other-bucket   : ad-hoc `harness-doctor` dispatch. Drives AC9, AC13.
 *
 * Captures hero screenshots into the feature folder so the QA report can
 * link them as primary supplementary evidence (the Tauri-shell screenshots
 * are still the load-bearing AC18-AC21 proof — captured separately by the
 * Lead via `screencapture`).
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK = path.resolve(
  __dirname,
  'fixtures/init-mock-subagent-status-and-roster-fix.js',
);
const FEAT = path.resolve(
  __dirname,
  '../../docs/features/subagent-status-and-roster-fix',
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
  await page.goto(`/?scenario=${scenario}&mode=replay`);
  await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 6000 });
  await expect(page.getByTestId('sub-agents-tier')).toBeVisible();
}

// ──────────────────────────────────────────────────────────────────────────
// AC3 / AC5 — all-done scenario: chip bar reads ≥1 done · 0 stuck.
// ──────────────────────────────────────────────────────────────────────────

test('AC3+AC5: all-done scenario flips every canonical card to done', async ({
  page,
}) => {
  await gotoScenario(page, 'all-done');

  const tabs = page.getByTestId('sub-agent-tabs');
  await expect(tabs).toBeVisible();

  const doneCount = await tabs.locator('[data-testid="sub-agent-tab-done"] .sub-agent-tab-count').textContent();
  const failedCount = await tabs.locator('[data-testid="sub-agent-tab-failed"] .sub-agent-tab-count').textContent();
  expect(Number(doneCount)).toBeGreaterThanOrEqual(5);
  // Failed bucket includes legacy 'stuck' (AC15). On the post-fix all-done
  // path no dispatch should land there.
  expect(Number(failedCount)).toBe(0);

  // Hero screenshot: the chip bar reading e.g. `Active 0 · Done 5 · Failed 0`.
  await page.screenshot({
    path: path.join(SHOTS, '01-hero-all-done.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// AC10 — every canonical role card non-empty for at least one role that ran.
// ──────────────────────────────────────────────────────────────────────────

test('AC10: canonical role cards each show non-empty footer post-fix', async ({
  page,
}) => {
  await gotoScenario(page, 'all-done');

  const cards = page.getByTestId('role-card');
  await expect(cards).toHaveCount(5);

  // None of the 5 canonical cards may render the em-dash placeholder
  // (that placeholder ships when a role has zero dispatches; in the
  // all-done scenario every role ran exactly one).
  const emDashes = await page.locator('.role-card-em-dash').count();
  expect(emDashes).toBe(0);

  // At least 3 cards in non-idle data-state (AC20 supporting evidence).
  const states = await cards.evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-state')),
  );
  const nonIdle = states.filter((s) => s && s !== 'idle');
  expect(nonIdle.length).toBeGreaterThanOrEqual(3);
});

// ──────────────────────────────────────────────────────────────────────────
// AC12 — OTHER bucket hidden when all dispatches resolve to canonical roles.
// ──────────────────────────────────────────────────────────────────────────

test('AC12: OTHER bucket is NOT rendered on the all-done scenario', async ({
  page,
}) => {
  await gotoScenario(page, 'all-done');

  const cards = page.getByTestId('role-card');
  const labels = await cards
    .locator('.role-card-name')
    .allTextContents();
  expect(labels.map((l) => l.toUpperCase())).not.toContain('OTHER');
});

// ──────────────────────────────────────────────────────────────────────────
// AC2 + AC15 — mixed-failure: failed bucket populated, Failed tab non-zero.
// ──────────────────────────────────────────────────────────────────────────

test('AC2+AC15: mixed-failure shows 1 done, 1 failed, 1 active', async ({
  page,
}) => {
  await gotoScenario(page, 'mixed-failure');
  const tabs = page.getByTestId('sub-agent-tabs');
  await expect(tabs).toBeVisible();

  const doneText = await tabs
    .locator('[data-testid="sub-agent-tab-done"] .sub-agent-tab-count')
    .textContent();
  const failedText = await tabs
    .locator('[data-testid="sub-agent-tab-failed"] .sub-agent-tab-count')
    .textContent();
  const activeText = await tabs
    .locator('[data-testid="sub-agent-tab-active"] .sub-agent-tab-count')
    .textContent();
  expect(Number(doneText)).toBe(1);
  expect(Number(failedText)).toBe(1);
  expect(Number(activeText)).toBe(1);

  // Hero screenshot: failed-state evidence.
  await page.screenshot({
    path: path.join(SHOTS, '02-mixed-failure-chipbar.png'),
    fullPage: false,
  });

  // Q-DEV-5 — aria-label uses the new `done` / `failed` vocabulary.
  const labels = await page
    .getByTestId('role-card')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''));
  const hasDone = labels.some((l) => /,\s*done(,|$)/.test(l));
  const hasFailed = labels.some((l) => /,\s*failed(,|$)/.test(l));
  expect(hasDone).toBe(true);
  expect(hasFailed).toBe(true);
});

// ──────────────────────────────────────────────────────────────────────────
// Q-DESIGN-1 — ✓ glyph on done dot, ✕ glyph on failed dot.
// ──────────────────────────────────────────────────────────────────────────

test('Q-DESIGN-1: ✓ / ✕ glyphs render in dot for done/failed cards', async ({
  page,
}) => {
  await gotoScenario(page, 'mixed-failure');
  const glyphs = await page
    .locator('.role-card-dot-glyph')
    .allTextContents();
  expect(glyphs).toContain('✓');
  expect(glyphs).toContain('✕');
});

// ──────────────────────────────────────────────────────────────────────────
// AC9 + AC13 — non-canonical role lands in OTHER bucket; UI still works.
// ──────────────────────────────────────────────────────────────────────────

test('AC9+AC13: non-canonical role renders the OTHER bucket', async ({
  page,
}) => {
  await gotoScenario(page, 'other-bucket');

  const cards = page.getByTestId('role-card');
  // 5 canonical + OTHER = 6 cards.
  await expect(cards).toHaveCount(6);

  const labels = (
    await cards.locator('.role-card-name').allTextContents()
  ).map((l) => l.toUpperCase());
  expect(labels).toContain('OTHER');

  // Snapshot the OTHER-bucket scenario as a regression baseline.
  await page.screenshot({
    path: path.join(SHOTS, '03-other-bucket-shown.png'),
    fullPage: false,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Q-DEV-5 + AC3 — sub-agent card body uses DONE / FAILED vocabulary.
// ──────────────────────────────────────────────────────────────────────────

test('Q-DEV-5: SubAgentCard status badges read DONE / FAILED with inset glyph', async ({
  page,
}) => {
  await gotoScenario(page, 'mixed-failure');

  // Switch to the All tab so we see every card regardless of bucket.
  await page.getByTestId('sub-agent-tab-all').click();

  const cards = page.getByTestId('sub-agent-card');
  await expect(cards.first()).toBeVisible();

  const statusTexts = await cards
    .locator('[data-testid="card-status"]')
    .allTextContents();
  // At least one DONE and one FAILED card present.
  expect(statusTexts.some((s) => /done/i.test(s))).toBe(true);
  expect(statusTexts.some((s) => /failed/i.test(s))).toBe(true);

  // Inset glyphs on done/failed badges.
  const glyphs = await page
    .locator('[data-testid="card-status"] .badge-glyph')
    .allTextContents();
  expect(glyphs).toContain('✓');
  expect(glyphs).toContain('✕');
});

// ──────────────────────────────────────────────────────────────────────────
// Light/dark parity — chip bar + roster strip render legibly under light.
// ──────────────────────────────────────────────────────────────────────────

test('Light theme: roster strip + chip bar render legibly', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    colorScheme: 'light',
    viewport: { width: 1280, height: 800 },
  });
  const page = await ctx.newPage();
  await page.addInitScript({ path: MOCK });
  await page.goto('/?scenario=all-done&mode=replay');
  await expect(page.getByTestId('sub-agents-tier')).toBeVisible({ timeout: 6000 });
  await page.screenshot({
    path: path.join(SHOTS, '04-light-theme-all-done.png'),
    fullPage: false,
  });
  await ctx.close();
});
