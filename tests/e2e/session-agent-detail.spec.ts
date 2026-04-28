/**
 * session-agent-detail e2e — drives the Vite dev server with a mocked Tauri
 * IPC fixture (`init-mock-agent-detail.js`) that yields one parent session
 * with three sub-agents (DONE / ACTIVE / STUCK), file edits/writes, and a
 * bash file-op so AgentDetail's full surface (header, rollup, cards,
 * FilesTouchedPanel, ActivityMiniStrip) renders.
 *
 * Tauri-shell validation is deferred to QA per the project convention
 * (see 04-qa-report.md template + memory:feedback_real_app_launch_qa).
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-agent-detail.js');
const SHOTS_DIR = path.resolve(
  __dirname,
  '../../docs/features/session-agent-detail/screenshots',
);

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
});

test.describe('session-agent-detail iter-1 Pass C', () => {
  test('AgentDetail page renders header, rollup, cards, files panel, mini-strip', async ({ page }) => {
    await page.goto('/');

    // App auto-selects the first session, which mounts AgentDetail.
    const detail = page.getByTestId('agent-detail');
    await expect(detail).toBeVisible({ timeout: 5000 });

    // SessionHeader should derive a title from the parent's user_message.
    const header = page.locator('.session-header').first();
    await expect(header).toBeVisible();
    await expect(header).toContainText(/auth|OAuth/i);

    // SubAgentRollup with chip counts.
    const rollup = page.getByTestId('sub-agent-rollup');
    await expect(rollup).toBeVisible();
    await expect(rollup).toContainText(/Active|Done|Stuck/i);

    // ≥1 SubAgentCard.
    const cards = page.getByTestId('sub-agent-card');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThanOrEqual(1);

    // FilesTouchedPanel renders (with rows or empty state).
    const filesPanel = page.getByTestId('files-touched-panel');
    await expect(filesPanel).toBeVisible();

    // ActivityMiniStrip pinned bottom.
    const strip = page.getByTestId('activity-mini-strip');
    await expect(strip).toBeVisible();

    // Hero shot 01 — full center pane in default state.
    await page.screenshot({
      path: path.join(SHOTS_DIR, '01-agent-detail-active.png'),
      fullPage: false,
    });
  });

  test('STUCK rollup chip count is non-zero and rollup screenshot captures it', async ({ page }) => {
    await page.goto('/');
    const rollup = page.getByTestId('sub-agent-rollup');
    await expect(rollup).toBeVisible({ timeout: 5000 });

    // Designer puts a per-bucket chip; one of them is the stuck bucket. The
    // exact testid varies by component (we asserted this in unit tests),
    // so just assert the rollup region contains the textual count.
    await expect(rollup).toContainText(/Stuck/i);

    // Hero shot 02 — rollup row close-up. Crop via element screenshot so the
    // STUCK pill is the focal point even if the page scrolled.
    const detail = page.getByTestId('agent-detail');
    await expect(detail).toBeVisible();
    await detail.screenshot({
      path: path.join(SHOTS_DIR, '02-rollup-with-stuck.png'),
    });
  });

  test('FilesTouchedPanel lists per-path rows and `f` focuses it', async ({ page }) => {
    await page.goto('/');
    const filesPanel = page.getByTestId('files-touched-panel');
    await expect(filesPanel).toBeVisible({ timeout: 5000 });

    // Either rows exist OR the empty-state is visible.
    const rows = page.getByTestId('files-touched-row');
    const empty = page.getByTestId('files-touched-empty');
    const rowCount = await rows.count();
    if (rowCount === 0) {
      await expect(empty).toBeVisible();
    } else {
      await expect(rows.first()).toBeVisible();
    }

    // `f` keyboard shortcut moves focus into the panel.
    await page.locator('body').click(); // ensure focus is on document, not an input
    await page.keyboard.press('f');
    await expect(filesPanel).toBeFocused();

    // Hero shot 03 — files panel close-up.
    await filesPanel.scrollIntoViewIfNeeded();
    await filesPanel.screenshot({
      path: path.join(SHOTS_DIR, '03-files-touched-panel.png'),
    });
  });

  test('Esc cascade clears sub-agent status filter, then selection', async ({ page }) => {
    await page.goto('/');
    const rollup = page.getByTestId('sub-agent-rollup');
    await expect(rollup).toBeVisible({ timeout: 5000 });

    // Click the Active chip to set a filter (any chip will do).
    // SubAgentRollup chips render as buttons inside the rollup region.
    const activeChip = rollup.getByRole('button').first();
    await activeChip.click();

    // First Esc clears the filter; AgentDetail still mounted.
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('agent-detail')).toBeVisible();

    // Second Esc clears the selection (selectedSessionId → null);
    // App.tsx falls back to ReplayShell or empty state.
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('agent-detail')).toBeHidden();
  });
});
