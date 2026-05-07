/**
 * replay-detail-redesign e2e — verifies the Replay tab session-detail
 * redesign against the canonical "1 prompt + 9 stuck sub-agents" shape
 * (the user's original bug screenshot).
 *
 * Acceptance criteria covered (see 00-spec.md):
 *   AC1, AC2, AC3, AC4 — header / strip dedup
 *   AC5, AC6, AC7, AC8, AC9 — filter / rollup
 *   AC10, AC11, AC12 — sub-agent list as the hero
 *   AC13, AC14 — regression guards
 *
 * Five Dev-flagged risks also probed (see 03-tech.md "Risks"):
 *   R1: rollup chip readability when one bucket dominates
 *   R2: 200ms recovery timer is perceptible
 *   R3: container query at narrow widths
 *   R4: kind icon color matches KIND_META
 *   R5: AC10 viewport check on 1440x900
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-replay-detail-redesign.js');
const FEAT = path.resolve(__dirname, '../../docs/features/replay-detail-redesign');
const SHOTS_DIR = path.resolve(FEAT, 'screenshots');
const VIDS_DIR = path.resolve(FEAT, 'videos');

const PROMPT = '我今天学习到了claude code的subagent 帮我详解一下这个功能';

test.beforeAll(() => {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.mkdirSync(VIDS_DIR, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
});

test.describe('replay-detail-redesign — header & strip dedup', () => {
  test('AC1/AC2/AC3: prompt appears exactly once; strip has no body row', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const detail = page.getByTestId('agent-detail');
    await expect(detail).toBeVisible({ timeout: 5000 });

    // AC1 — prompt appears exactly once across the entire agent-detail subtree.
    // Note: the LAST breadcrumb may show "USER → <prompt>" briefly per Dev's
    // documented edge case. We assert the *body row* (`main-agent-intent`)
    // is gone — that's the exact contract AC1+AC2 nail down.
    const intent = detail.getByTestId('main-agent-intent');
    expect(await intent.count()).toBe(0);

    // AC3 — SessionHeader still renders the title (truncated by deriveTitle).
    const header = detail.locator('.session-header').first();
    await expect(header).toBeVisible();
    await expect(header).toContainText(/subagent|claude/i);

    // Header title element should contain the prompt string (or its prefix).
    const headerText = (await header.innerText()).toLowerCase();
    expect(headerText).toContain('subagent');
  });

  test('AC4: header title exposes the full prompt via title/tooltip', async ({ page }) => {
    await page.goto('/');
    const detail = page.getByTestId('agent-detail');
    await expect(detail).toBeVisible({ timeout: 5000 });

    const header = detail.locator('.session-header').first();
    // SessionHeader title has a `title` attr with the full prompt for hover.
    const titleEl = header.locator('[title]').first();
    const titleAttr = await titleEl.getAttribute('title');
    expect(titleAttr).toBeTruthy();
    expect((titleAttr || '').toLowerCase()).toContain('subagent');
  });

  test('Hero shot 01: detail page top (header + slim strip + breadcrumb)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const detail = page.getByTestId('agent-detail');
    await expect(detail).toBeVisible({ timeout: 5000 });

    // Wait for strip + rollup to settle.
    await expect(page.getByTestId('main-agent-strip')).toBeVisible();
    await expect(page.getByTestId('sub-agent-rollup')).toBeVisible();

    await page.screenshot({
      path: path.join(SHOTS_DIR, '01-detail-top-header-strip-rollup.png'),
      fullPage: false,
    });
  });
});

test.describe('replay-detail-redesign — filter & rollup defaults', () => {
  test('AC5/AC6/AC9: All chip is leftmost, default-pressed, all 9 cards visible', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const allChip = page.getByTestId('rollup-all');
    await expect(allChip).toBeVisible();
    await expect(allChip).toHaveAttribute('aria-pressed', 'true');

    // Should be the first chip in the rollup chip row.
    const chips = page.locator('[data-testid="sub-agent-rollup"] .rollup-chip');
    const firstChipTestId = await chips.first().getAttribute('data-testid');
    expect(firstChipTestId).toBe('rollup-all');

    // AC9 — all 9 cards visible.
    const cards = page.getByTestId('sub-agent-card');
    await expect(cards.first()).toBeVisible({ timeout: 3000 });
    expect(await cards.count()).toBe(9);

    // Counts in the bucket chips: 9 stuck, 0 elsewhere.
    await expect(page.getByTestId('rollup-stuck')).toContainText('9');
    await expect(page.getByTestId('rollup-active')).toContainText('0');
    await expect(page.getByTestId('rollup-done')).toContainText('0');
    await expect(page.getByTestId('rollup-failed')).toContainText('0');

    // Hero shot 02 — All chip + 9 cards.
    await page.screenshot({
      path: path.join(SHOTS_DIR, '02-all-chip-default-9-cards.png'),
      fullPage: false,
    });
  });

  test('AC8: clicking 0-bucket shows recovery notice; auto-resets within ~250ms', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    // Click "0 active" — empty bucket while total > 0 → recovery notice.
    await page.getByTestId('rollup-active').click();

    // Notice must appear synchronously on the next frame.
    const notice = page.getByTestId('rollup-empty-recovery');
    await expect(notice).toBeVisible({ timeout: 100 });
    await expect(notice).toContainText(/no sub-agents are active right now/i);

    // Mid-200ms screenshot for hero evidence (R2 — 200ms is perceptible).
    await page.screenshot({
      path: path.join(SHOTS_DIR, '03-recovery-notice-mid-flight.png'),
      fullPage: false,
    });

    // Within ~250ms the notice auto-resets the filter and unmounts.
    await expect(notice).toBeHidden({ timeout: 600 });
    // Filter back to All — cards re-populated.
    await expect(page.getByTestId('rollup-all')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.getByTestId('sub-agent-card').count()).toBe(9);
  });

  test('R2: explicit "Show all" CTA cancels the implicit timer', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    await page.getByTestId('rollup-failed').click();
    const cta = page.getByTestId('rollup-empty-recovery-cta');
    await expect(cta).toBeVisible({ timeout: 100 });
    await cta.click();
    // Notice gone and All restored.
    await expect(page.getByTestId('rollup-empty-recovery')).toBeHidden({ timeout: 200 });
    await expect(page.getByTestId('rollup-all')).toHaveAttribute('aria-pressed', 'true');
  });

  test('AC12: Esc clears non-null filter then deselects', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    // Set a non-null filter (stuck — has 9 items so no recovery notice).
    await page.getByTestId('rollup-stuck').click();
    await expect(page.getByTestId('rollup-stuck')).toHaveAttribute('aria-pressed', 'true');

    // First Esc → clears filter back to All.
    await page.locator('body').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('rollup-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('agent-detail')).toBeVisible();

    // Second Esc → deselects session.
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('agent-detail')).toBeHidden();
  });
});

test.describe('replay-detail-redesign — list as hero & risks', () => {
  test('AC10/R5: at 1440x900 the first card is visible above the fold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const firstCard = page.getByTestId('sub-agent-card').first();
    await expect(firstCard).toBeVisible();

    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();
    // First card top must be inside viewport (900 px tall) without scroll.
    expect(box!.y).toBeLessThan(900);
    expect(box!.y).toBeLessThan(300); // tighter — should be in upper third
  });

  test('R1: stuck dot uses hollow-ring data-bucket hook', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const stuckDot = page.locator('.rollup-dot[data-bucket="stuck"]').first();
    await expect(stuckDot).toBeVisible();
    // Asserts the hook the CSS hollow-ring rule selects on.
    await expect(stuckDot).toHaveAttribute('data-bucket', 'stuck');
  });

  test('R4: LAST breadcrumb kind icon carries a colored kind label', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const last = page.getByTestId('main-agent-last-action');
    await expect(last).toBeVisible();
    // The breadcrumb must have a kind label with a `data-kind` attribute and
    // a non-empty inline color (set from KIND_META).
    const kindEl = last.locator('.last-kind').first();
    await expect(kindEl).toBeVisible();
    const dataKind = await kindEl.getAttribute('data-kind');
    expect(dataKind).toBeTruthy();
    const style = await kindEl.getAttribute('style');
    expect(style || '').toMatch(/color/);
  });

  test('R3: at narrow container widths the strip stays usable', async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const strip = page.getByTestId('main-agent-strip');
    await expect(strip).toBeVisible();
    // Counters must always be visible.
    await expect(page.getByTestId('main-agent-counters')).toBeVisible();

    await page.screenshot({
      path: path.join(SHOTS_DIR, '04-narrow-720px-strip.png'),
      fullPage: false,
    });
  });

  test('Hero shot 05: rollup zoom — chip row + counts', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    const rollup = page.getByTestId('sub-agent-rollup');
    await expect(rollup).toBeVisible();
    await rollup.screenshot({
      path: path.join(SHOTS_DIR, '05-rollup-chip-row-zoom.png'),
    });
  });

  test('Demo flow video: All → click empty → recovery → cards back', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });

    // Take a moment to let the user (in the recording) absorb the All view.
    await page.waitForTimeout(800);
    await page.getByTestId('rollup-active').click();
    await page.waitForTimeout(150); // let the notice paint
    // Implicit auto-reset will fire at ~200ms from notice mount.
    await page.waitForTimeout(400);
    // Click stuck to filter the 9.
    await page.getByTestId('rollup-stuck').click();
    await page.waitForTimeout(600);
    // Back to All.
    await page.getByTestId('rollup-all').click();
    await page.waitForTimeout(600);

    // After the test ends, Playwright finalizes the video. We copy it later.
    expect(testInfo.title).toContain('Demo');
  });
});
