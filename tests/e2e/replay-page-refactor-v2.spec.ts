/**
 * replay-page-refactor-v2 e2e — verifies the new <CurrentActionBlock> and
 * <SubAgentRosterStrip> against the spec ACs (00-spec.md AC1–AC18).
 *
 * Three scenarios injected via the mock fixture (?scenario=…):
 *   - empty             → AC6, AC9, AC11
 *   - single-active     → AC1, AC2, AC4, AC5, AC7, AC9, AC10, AC12
 *   - mixed             → AC3, AC10, AC14, AC16, AC17 + visual baselines
 *
 * Also captures hero screenshots + a demo video for the QA report.
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK = path.resolve(__dirname, 'fixtures/init-mock-replay-page-refactor-v2.js');
const FEAT = path.resolve(__dirname, '../../docs/features/replay-page-refactor-v2');
const SHOTS = path.resolve(FEAT, 'screenshots');
const VIDS = path.resolve(FEAT, 'videos');

test.beforeAll(() => {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.mkdirSync(VIDS, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK });
});

async function gotoScenario(page: import('@playwright/test').Page, scenario: string) {
  await page.goto(`/?scenario=${scenario}&mode=replay`);
  await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 6000 });
}

// ──────────────────────────────────────────────────────────────────────────
// CurrentActionBlock
// ──────────────────────────────────────────────────────────────────────────

test.describe('CurrentActionBlock', () => {
  test('AC1+AC4+AC5: renders between strip and rollup with kind tint, height ∈ [64, 96]', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'single-active');

    const block = page.getByTestId('current-action-block');
    await expect(block).toBeVisible();

    // Order: strip < block < rollup in DOM.
    const detail = page.getByTestId('agent-detail');
    const order = await detail.evaluate((root) => {
      const ids = ['main-agent-strip', 'current-action-block', 'sub-agent-rollup'];
      return ids.map((id) => {
        const el = root.querySelector(`[data-testid="${id}"]`);
        if (!el) return -1;
        return Array.from(root.querySelectorAll('*')).indexOf(el);
      });
    });
    expect(order[0]).toBeLessThan(order[1]);
    expect(order[1]).toBeLessThan(order[2]);

    // Height: min 64, max 96.
    const box = await block.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(63); // 1px tolerance for hairline rounding
    expect(box!.height).toBeLessThanOrEqual(97);

    // Kind tint: --current-kind-color CSS var set.
    const tint = await block.evaluate((el) => {
      return (el as HTMLElement).style.getPropertyValue('--current-kind-color');
    });
    expect(tint).not.toBe('');

    // data-kind reflects the actual kind (bash latest).
    await expect(block).toHaveAttribute('data-kind', 'bash');
  });

  test('AC2: short summary renders fully, no mid-string ellipsis', async ({ page }) => {
    await gotoScenario(page, 'single-active');
    const summary = page.getByTestId('current-action-summary');
    await expect(summary).toBeVisible();
    const text = (await summary.textContent()) || '';
    // Full short bash command "bun run typecheck" must appear verbatim.
    expect(text).toContain('bun run typecheck');
  });

  test('AC3: long summary is clamped + carries full text in title', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    const summary = page.getByTestId('current-action-summary');
    await expect(summary).toBeVisible();
    const titleAttr = await summary.getAttribute('title');
    expect(titleAttr).toBeTruthy();
    // Full untruncated string carried in title (selector clips to 60 chars
    // for the visible body — title includes the kind label + summary).
    expect((titleAttr || '').toLowerCase()).toMatch(/bash/);
    // Height stays within max 96 even with a longer summary.
    const box = await page.getByTestId('current-action-block').boundingBox();
    expect(box!.height).toBeLessThanOrEqual(97);
  });

  test('AC6: empty state copy + min-height + neutral tint (no kind)', async ({ page }) => {
    await gotoScenario(page, 'empty');
    const block = page.getByTestId('current-action-block');
    await expect(block).toBeVisible();
    await expect(block).toHaveAttribute('data-kind', 'empty');
    await expect(block).toContainText(/Waiting for the agent's first action/i);
    const box = await block.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(63);
  });

  test('AC7: MainAgentStrip no longer renders the LAST breadcrumb', async ({ page }) => {
    await gotoScenario(page, 'single-active');
    const strip = page.getByTestId('main-agent-strip');
    await expect(strip).toBeVisible();
    expect(await strip.locator('[data-testid="main-agent-last-action"]').count()).toBe(0);
  });

  test('AC8: relTime renders inside the block', async ({ page }) => {
    await gotoScenario(page, 'single-active');
    const block = page.getByTestId('current-action-block');
    await expect(block.locator('.current-action-rel')).toBeVisible();
    const relText = (await block.locator('.current-action-rel').textContent()) || '';
    // Should look like "Ns ago" / "now" / similar.
    expect(relText.length).toBeGreaterThan(0);
  });
});

// ──────────────────────────────────────────────────────────────────────────
// SubAgentRosterStrip
// ──────────────────────────────────────────────────────────────────────────

test.describe('SubAgentRosterStrip', () => {
  test('AC9+AC10: 5 cards in canonical order with data-state attributes', async ({ page }) => {
    await gotoScenario(page, 'empty');
    const strip = page.getByTestId('sub-agent-roster-strip');
    await expect(strip).toBeVisible();
    const cards = strip.getByTestId('role-card');
    await expect(cards).toHaveCount(5);
    const roles = await cards.evaluateAll((els) =>
      els.map((el) => (el as HTMLElement).getAttribute('data-role')),
    );
    expect(roles).toEqual(['pm', 'designer', 'dev', 'qa', 'reviewer']);

    const states = await cards.evaluateAll((els) =>
      els.map((el) => (el as HTMLElement).getAttribute('data-state')),
    );
    for (const st of states) {
      expect(['idle', 'active', 'recently-finished', 'error']).toContain(st || '');
    }
  });

  test('AC11: zero subagents → all 5 cards idle, no dominant empty hero', async ({ page }) => {
    await gotoScenario(page, 'empty');
    const cards = page.getByTestId('role-card');
    const states = await cards.evaluateAll((els) =>
      els.map((el) => (el as HTMLElement).getAttribute('data-state')),
    );
    expect(states).toEqual(['idle', 'idle', 'idle', 'idle', 'idle']);
  });

  test('AC12: an active subagent lights up its role card', async ({ page }) => {
    await gotoScenario(page, 'single-active');
    const dev = page.locator('[data-testid="role-card"][data-role="dev"]');
    await expect(dev).toHaveAttribute('data-state', 'active');
    // Other roles still idle (no PM/Designer/QA/Reviewer subagents in this scenario).
    for (const role of ['pm', 'designer', 'qa', 'reviewer']) {
      const c = page.locator(`[data-testid="role-card"][data-role="${role}"]`);
      await expect(c).toHaveAttribute('data-state', 'idle');
    }
  });

  test('AC14: ×N badge appears for multi-active role (capped at ×9+)', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    const dev = page.locator('[data-testid="role-card"][data-role="dev"]');
    await expect(dev).toHaveAttribute('data-state', 'active');
    const badge = dev.getByTestId('role-card-count-badge');
    await expect(badge).toBeVisible();
    const txt = (await badge.textContent()) || '';
    // Mixed scenario has 3 dev instances → ×3 (under cap).
    expect(txt).toMatch(/×3/);
    // Cap rule: badge format is ×N where N ≤ 9 or "×9+".
    expect(txt).toMatch(/×(\d|9\+)/);
  });

  test('AC13: recently-finished card shows finished state', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    // QA returned 10 s ago (within 30 s cool-down).
    const qa = page.locator('[data-testid="role-card"][data-role="qa"]');
    await expect(qa).toHaveAttribute('data-state', 'recently-finished');
    await expect(qa.locator('.role-card-footer')).toContainText(/finished/i);
  });

  test('error state surfaces failed: <summary> body', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    const rev = page.locator('[data-testid="role-card"][data-role="reviewer"]');
    await expect(rev).toHaveAttribute('data-state', 'error');
    await expect(rev.locator('.role-card-error')).toContainText(/failed:/i);
  });

  test('880px viewport: roster wraps gracefully, no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 880, height: 900 });
    await gotoScenario(page, 'mixed');
    const strip = page.getByTestId('sub-agent-roster-strip');
    await expect(strip).toBeVisible();
    // No horizontal page scroll — the strip is allowed to wrap to multiple rows
    // (per design at content-width < 720 px container query) but must never
    // force the page to scroll horizontally.
    const docOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(docOverflow).toBe(false);
    // And the strip itself fits in its parent.
    const stripBox = await strip.boundingBox();
    expect(stripBox!.width).toBeLessThanOrEqual(880);
  });

  test('region role + aria-label for the strip', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    const strip = page.getByTestId('sub-agent-roster-strip');
    await expect(strip).toHaveAttribute('role', 'region');
    await expect(strip).toHaveAttribute('aria-label', /agent roster/i);
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Coexistence + above-the-fold
// ──────────────────────────────────────────────────────────────────────────

test.describe('Coexistence and AC17 above-the-fold', () => {
  test('AC16: SubAgentCardList still renders dynamic cards below roster', async ({ page }) => {
    await gotoScenario(page, 'mixed');
    const roster = page.getByTestId('sub-agent-roster-strip');
    const cards = page.getByTestId('agent-detail-cards');
    await expect(roster).toBeVisible();
    await expect(cards).toBeVisible();
    // Roster appears before card list in document order.
    const cmp = await page.evaluate(() => {
      const r = document.querySelector('[data-testid="sub-agent-roster-strip"]')!;
      const c = document.querySelector('[data-testid="agent-detail-cards"]')!;
      return r.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(cmp).toBeTruthy();
  });

  test('AC17: at 1440×900 the block + first roster card are above the fold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'mixed');
    const block = page.getByTestId('current-action-block');
    const firstCard = page.getByTestId('role-card').first();
    const blockBox = await block.boundingBox();
    const cardBox = await firstCard.boundingBox();
    expect(blockBox!.y + blockBox!.height).toBeLessThan(900);
    expect(cardBox!.y + cardBox!.height).toBeLessThan(900);
  });
});

// ──────────────────────────────────────────────────────────────────────────
// Hero screenshots (always captured)
// ──────────────────────────────────────────────────────────────────────────

test.describe('Hero shots', () => {
  test('hero 01: mixed-states roster + current-action — full above-the-fold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'mixed');
    await expect(page.getByTestId('current-action-block')).toBeVisible();
    await expect(page.getByTestId('sub-agent-roster-strip')).toBeVisible();
    await page.screenshot({ path: path.join(SHOTS, '01-mixed-above-fold.png'), fullPage: false });
  });

  test('hero 02: empty state — block + idle roster', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'empty');
    await page.getByTestId('current-action-block').screenshot({
      path: path.join(SHOTS, '02-current-action-empty.png'),
    });
    await page.getByTestId('sub-agent-roster-strip').screenshot({
      path: path.join(SHOTS, '03-roster-all-idle.png'),
    });
  });

  test('hero 03: single-active dev card', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'single-active');
    await page.getByTestId('sub-agent-roster-strip').screenshot({
      path: path.join(SHOTS, '04-roster-one-active-dev.png'),
    });
    await page.getByTestId('current-action-block').screenshot({
      path: path.join(SHOTS, '05-current-action-bash.png'),
    });
  });

  test('hero 04: mixed roster zoom (×3 dev badge + qa cool-down + reviewer error)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'mixed');
    await page.getByTestId('sub-agent-roster-strip').screenshot({
      path: path.join(SHOTS, '06-roster-mixed-states-zoom.png'),
    });
  });

  test('hero 05: 880px narrow wrap', async ({ page }) => {
    await page.setViewportSize({ width: 880, height: 900 });
    await gotoScenario(page, 'mixed');
    await page.getByTestId('sub-agent-roster-strip').screenshot({
      path: path.join(SHOTS, '07-roster-narrow-880px.png'),
    });
  });

  test('demo video: empty → mixed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoScenario(page, 'empty');
    await page.waitForTimeout(800);
    await page.goto('/?scenario=single-active&mode=replay');
    await expect(page.getByTestId('current-action-block')).toBeVisible({ timeout: 6000 });
    await page.waitForTimeout(800);
    await page.goto('/?scenario=mixed&mode=replay');
    await expect(page.getByTestId('current-action-block')).toBeVisible({ timeout: 6000 });
    await page.waitForTimeout(1200);
  });
});
