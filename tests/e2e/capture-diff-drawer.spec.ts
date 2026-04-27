import { test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
const OUT = '/Users/mengxionghan/workspace/agent-viz/docs/features/replay-node-graph/screenshots/iter1-real-shell-replay-diff-drawer.png';

test('capture: replay diff drawer with file_edit selected', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.addInitScript({ path: MOCK_PATH });
  await page.goto('/?mode=replay');
  await page.waitForSelector('[data-testid=timeline-view]', { timeout: 5000 });
  await page.waitForTimeout(500);
  // Click the EDIT row.
  const editRow = page.locator('[data-testid=timeline-row]').filter({ hasText: 'EDIT' }).first();
  await editRow.waitFor({ timeout: 3000 });
  await editRow.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT });
});
