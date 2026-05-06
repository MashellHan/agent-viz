/**
 * replay-content-density e2e — verifies B1/B2/B3 acceptance criteria
 * against the mocked Tauri shell on the Vite dev server.
 *
 * The card list virtualizes when count > 8, so iterating across all 12 cards
 * requires scrolling the virtualized parent. Tests below either scroll the
 * virtualized container or only check the cards that the virtualizer has
 * realised.
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-replay-content-density.js');
const FEAT = path.resolve(__dirname, '../../docs/features/replay-content-density');
const SHOTS_DIR = path.resolve(FEAT, 'screenshots');
const VIDEOS_DIR = path.resolve(FEAT, 'videos');

test.beforeAll(() => {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
});

test.describe('replay-content-density — B1/B2/B3', () => {
  test('mounts AgentDetail with the parent session selected', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
  });

  test('B1 AC1/AC4: CurrentActionBlock NEVER renders the literal string "subagent"', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    const block = page.getByTestId('current-action-block');
    await expect(block).toBeVisible();
    const summary = page.getByTestId('current-action-summary');
    await expect(summary).toBeVisible();
    const text = (await summary.textContent())?.trim() ?? '';
    expect(text.toLowerCase()).not.toBe('subagent');

    const state = await block.getAttribute('data-state');
    expect(state).not.toBe('parent-empty');
    expect(['parent-own', 'parent-drilled', 'parent-dispatch-terminated']).toContain(state);

    await page.screenshot({
      path: path.join(SHOTS_DIR, '01-current-action-block-not-literal-subagent.png'),
      fullPage: false,
    });
  });

  test('B2 AC9: OTHER aggregator card appears at right end when non-canonical sub-agents exist', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    const strip = page.getByTestId('sub-agent-roster-strip');
    await expect(strip).toBeVisible();

    const cards = strip.getByTestId('role-card');
    await expect.poll(async () => cards.count(), { timeout: 5000 }).toBeGreaterThanOrEqual(6);

    const allRoles = await cards.evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-role')),
    );
    expect(allRoles[allRoles.length - 1]).toBe('__other__');

    await page.screenshot({
      path: path.join(SHOTS_DIR, '02-roster-strip-with-OTHER-card.png'),
      fullPage: false,
      clip: { x: 0, y: 100, width: 1280, height: 280 },
    });
  });

  test('B2 AC7/AC8: at least one role card renders state=active and a populated body', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    const strip = page.getByTestId('sub-agent-roster-strip');
    await expect(strip).toBeVisible();

    const activeCards = strip.locator('[data-testid="role-card"][data-state="active"]');
    await expect.poll(async () => activeCards.count(), { timeout: 5000 }).toBeGreaterThanOrEqual(1);
  });

  test('B3 AC13/AC14: clicking a sub-agent card opens the inspector', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    const cards = page.getByTestId('sub-agent-card');
    expect(await cards.count()).toBeGreaterThan(0);

    await cards.first().click();
    await expect(page.getByTestId('agent-conversation')).toBeVisible({ timeout: 3000 });
  });

  test('B3 AC16/AC17/AC18/AC19: each rendered sub-agent card opens a non-blank inspector with a status badge mirror', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    // Iterate however many cards the (possibly virtualized) DOM realises.
    // We click each, verify Inspector populates, and account for the badge
    // mirror on every empty-state.
    const cardLocator = page.getByTestId('sub-agent-card');
    const initialCount = await cardLocator.count();
    expect(initialCount).toBeGreaterThanOrEqual(6);

    let everBlank = 0;
    let withBadge = 0;
    let withTranscript = 0;

    for (let i = 0; i < initialCount; i++) {
      const card = cardLocator.nth(i);
      // Re-resolve count each iteration (virtualizer may re-render).
      if ((await card.count()) === 0) continue;
      await card.scrollIntoViewIfNeeded();
      await card.click();

      const convo = page.getByTestId('agent-conversation');
      await expect(convo).toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(180);

      const empty = page.getByTestId('agent-convo-empty');
      const emptyCount = await empty.count();
      const scroll = page.getByTestId('agent-convo-scroll');
      const scrollVisible = await scroll.isVisible().catch(() => false);

      if (emptyCount === 0 && !scrollVisible) {
        everBlank += 1;
      }
      if (emptyCount > 0) {
        const badge = page.getByTestId('agent-convo-empty-badge');
        if ((await badge.count()) > 0) withBadge += 1;
      } else if (scrollVisible) {
        withTranscript += 1;
      }
    }

    // Hard guarantee: every single card click produced *something* in the
    // inspector. A blank panel is a regression on inspector-agent-conversation.
    expect(everBlank).toBe(0);
    // Every empty-state we saw must have a mirrored badge (AC19), and every
    // populated transcript counts toward "non-blank inspector" too.
    expect(withBadge + withTranscript).toBe(initialCount);
  });

  test('B3 risk #2: card "Open in Replay" button does NOT also trigger Inspector selection (stopPropagation)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);

    const card = page.getByTestId('sub-agent-card').first();
    const open = card.getByTestId('card-open-replay');
    if ((await open.count()) === 0) {
      test.info().annotations.push({ type: 'note', description: 'card-open-replay button absent in this layout; nothing to verify for stopPropagation' });
      return;
    }

    const beforeConvo = await page.getByTestId('agent-conversation').count();
    await open.click();
    await page.waitForTimeout(200);
    const afterConvo = await page.getByTestId('agent-conversation').count();
    // The Open button must NOT also propagate to the body's onSelect
    // (which would mount the conversation body). It should switch to Replay
    // mode (or be a no-op stopPropagation), not pin the agent.
    expect(afterConvo).toBeLessThanOrEqual(beforeConvo);
  });

  test('hero capture: full AgentDetail page screenshot for QA report', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);

    await page.screenshot({
      path: path.join(SHOTS_DIR, '00-agent-detail-overview.png'),
      fullPage: true,
    });

    // Capture hero of the active-card body row by scrolling to roster.
    const strip = page.getByTestId('sub-agent-roster-strip');
    await strip.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(SHOTS_DIR, '02b-roster-strip-active-cards.png'),
      fullPage: false,
    });

    await page.getByTestId('sub-agent-card').first().click();
    await expect(page.getByTestId('agent-conversation')).toBeVisible();
    await page.waitForTimeout(400);

    await page.screenshot({
      path: path.join(SHOTS_DIR, '03-stuck-card-clicked-inspector-populated.png'),
      fullPage: true,
    });

    const empty = page.getByTestId('agent-convo-empty');
    if ((await empty.count()) > 0) {
      await empty.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await page.screenshot({
        path: path.join(SHOTS_DIR, '04-empty-state-with-mirrored-badge.png'),
        fullPage: false,
      });
    }
  });
});
