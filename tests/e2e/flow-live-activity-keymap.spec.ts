import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
const SHOTS = path.resolve(__dirname, '../../docs/features/flow-live-activity/screenshots');

test('AC1+AC2: Cmd-1/Cmd-2 keyboard switches Flow/Replay tabs', async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
  await page.goto('/?mode=replay');
  await page.waitForSelector('[data-testid="inspector"], [data-testid="inspector-rail"]', { timeout: 7000 });
  // Cmd-1 to Flow
  await page.keyboard.press('Meta+1');
  await page.waitForSelector('[data-testid="live-flow-shell"]', { timeout: 5000 });
  await page.screenshot({ path: path.join(SHOTS, '08-cmd1-keymap-flow.png') });
  // Cmd-2 back to Replay
  await page.keyboard.press('Meta+2');
  // Replay can be either ReplayShell or AgentDetail (with selection)
  await page.waitForFunction(() => !document.querySelector('[data-testid="live-flow-shell"]'), { timeout: 5000 });
  await page.screenshot({ path: path.join(SHOTS, '09-cmd2-keymap-replay.png') });
  // Cmd-3 overview
  await page.keyboard.press('Meta+3');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOTS, '10-cmd3-keymap-overview.png') });
});
