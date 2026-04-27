import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * session-foundation e2e — drives the Vite dev server with mocked Tauri IPC
 * (see tests/e2e/fixtures/init-mock.js). Verifies the data plane surfaces
 * called out in 00-spec.md acceptance criteria and the variant rendering
 * table in 02-design.md.
 *
 * The Tauri shell itself is NOT exercised here (tauri-driver in CI is
 * brittle). Tauri-shell validation is performed manually at milestone
 * gates and documented in 04-qa-report.md.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');

const SHOTS_DIR = path.resolve(
  __dirname,
  '../../docs/features/session-foundation/screenshots',
);
const VIDS_DIR = path.resolve(
  __dirname,
  '../../docs/features/session-foundation/videos',
);

test.beforeEach(async ({ page }) => {
  await page.addInitScript({ path: MOCK_PATH });
});

test.describe('session-foundation: list rendering', () => {
  test('AC1: lists all fixture sessions on first paint', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    await expect(rows).toHaveCount(5);
    await expect(page.locator('.left-header')).toContainText('Sessions');
    await expect(page.locator('.left-header')).toContainText('5');
  });

  test('AC: derived state badges — LIVE / IDLE / ENDED', async ({ page }) => {
    await page.goto('/');
    const rows = page.getByTestId('session-row');
    await expect(
      rows.filter({ hasText: 'jq-rewrite' }).locator('.badge'),
    ).toHaveText(/live/i);
    await expect(
      rows.filter({ hasText: 'pdf-tools' }).locator('.badge'),
    ).toHaveText(/idle/i);
    await expect(
      rows.filter({ hasText: 'doc-cleanup' }).locator('.badge'),
    ).toHaveText(/ended/i);
  });

  test('default-selects most-recent session and shows its spans', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.right-title')).toContainText('jq-rewrite');
    await expect(page.locator('[data-kind]').first()).toBeVisible();
  });
});

test.describe('session-foundation: clicking a session populates the right pane', () => {
  test('clicking the IDLE row swaps the right pane', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').filter({ hasText: 'pdf-tools' }).click();
    await expect(page.locator('.right-title')).toContainText('pdf-tools');
    await expect(page.locator('[data-kind="bash"]')).toBeVisible();
  });

  test('clicking the partial-parse session reveals the banner + unknown rows', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').filter({ hasText: 'legacy-app' }).click();
    await expect(page.locator('.partial-parse-banner')).toBeVisible();
    await expect(page.locator('.partial-parse-banner')).toContainText('4');
    await expect(page.locator('[data-kind="unknown"]').first()).toBeVisible();
  });

  test('clicking the empty (zero-span) session shows the waiting state', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('session-row').filter({ hasText: 'brand-new' }).click();
    await expect(page.locator('.right-empty')).toContainText(/waiting/i);
  });

  test('partial-parse warn glyph appears on the row', async ({ page }) => {
    await page.goto('/');
    const warnRow = page.getByTestId('session-row').filter({ hasText: 'legacy-app' });
    await expect(warnRow.locator('.session-warn')).toBeVisible();
  });
});

test.describe('session-foundation: variant rendering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  const cases: Array<[string, string | RegExp]> = [
    ['user_message', /Refactor the jq lexer/],
    ['assistant_text', /lexer/],
    ['assistant_thinking', /Thinking/],
    ['file_read', /lexer\.rs/],
    ['file_edit', /lexer\.rs/],
    ['file_write', /zero_copy\.rs/],
    ['bash', /cargo test/],
    ['skill_invoke', /superpowers:tdd/],
    ['mcp_tool_call', /linear-mcp · createIssue/],
    ['subagent_dispatch', /dev/],
    ['subagent_return', /Implementation complete/],
    ['todo_update', /3 items/],
    ['web_fetch', /jqlang\.org/],
    ['web_search', /rust zero copy lexer/],
    ['grep', /alloc/],
    ['glob', /\*\*\/\*\.rs/],
    ['hook_fired', /PreToolUse/],
    ['tool_other', /custom-linter/],
  ];

  for (const [kind, summaryRe] of cases) {
    test(`renders ${kind} with kind label + summary`, async ({ page }) => {
      const row = page.locator(`[data-kind="${kind}"]`).first();
      await expect(row).toBeVisible({ timeout: 5_000 });
      await expect(row.locator('.span-summary')).toContainText(summaryRe);
      await expect(row.locator('.span-kind')).toBeVisible();
    });
  }

  test('mcp / skill / subagent kind labels use distinct colors', async ({ page }) => {
    const mcpColor = await page
      .locator('[data-kind="mcp_tool_call"]')
      .first()
      .locator('.span-kind')
      .evaluate((el) => getComputedStyle(el).color);
    const skillColor = await page
      .locator('[data-kind="skill_invoke"]')
      .first()
      .locator('.span-kind')
      .evaluate((el) => getComputedStyle(el).color);
    const subagentColor = await page
      .locator('[data-kind="subagent_dispatch"]')
      .first()
      .locator('.span-kind')
      .evaluate((el) => getComputedStyle(el).color);
    expect(mcpColor).not.toBe(skillColor);
    expect(skillColor).not.toBe(subagentColor);
    expect(mcpColor).not.toBe(subagentColor);
  });

  test('clicking a row expands the body (mcp args become visible)', async ({ page }) => {
    const row = page.locator('[data-kind="mcp_tool_call"]').first();
    await row.click();
    await expect(row.locator('.span-body')).toBeVisible();
    await expect(row.locator('.span-body')).toContainText('lexer perf');
    await expect(row.locator('.span-body')).toContainText('MAI-2231');
  });

  test('sidechain spans get the sidechain visual marker', async ({ page }) => {
    await expect(page.locator('.span-row.sidechain').first()).toBeVisible();
  });
});

test.describe('session-foundation: showcase capture', () => {
  test('hero shots + demo video', async ({ page }) => {
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
    fs.mkdirSync(VIDS_DIR, { recursive: true });

    await page.goto('/');
    await page.waitForSelector('[data-testid="session-row"]');

    await page.screenshot({
      path: path.join(SHOTS_DIR, '01-populated-list-and-rich-spans.png'),
    });

    const rightPane = page.locator('.right-pane');
    await rightPane.screenshot({
      path: path.join(SHOTS_DIR, '02-variant-rendering-closeup.png'),
    });

    await page.getByTestId('session-row').filter({ hasText: 'legacy-app' }).click();
    await page.waitForSelector('.partial-parse-banner');
    await page.screenshot({
      path: path.join(SHOTS_DIR, '03-partial-parse-banner.png'),
    });

    await page.getByTestId('session-row').filter({ hasText: 'brand-new' }).click();
    await page.waitForSelector('.right-empty');
    await page.screenshot({
      path: path.join(SHOTS_DIR, '04-empty-session-waiting.png'),
    });

    await page.getByTestId('session-row').filter({ hasText: 'doc-cleanup' }).click();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(SHOTS_DIR, '05-ended-session-detail.png'),
    });

    // Demo flow that the recorded video will capture.
    await page.getByTestId('session-row').filter({ hasText: 'jq-rewrite' }).click();
    await page.waitForTimeout(300);
    await page.locator('[data-kind="mcp_tool_call"]').first().click();
    await page.waitForTimeout(400);
    await page.locator('[data-kind="bash"]').first().click();
    await page.waitForTimeout(400);
    await page.locator('[data-kind="todo_update"]').first().click();
    await page.waitForTimeout(400);
    await page.getByTestId('session-row').filter({ hasText: 'pdf-tools' }).click();
    await page.waitForTimeout(500);
  });
});

test.describe('session-foundation: live update path', () => {
  test('emitting session-list-changed re-pulls list_sessions', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('session-row')).toHaveCount(5);
    await page.evaluate(() => {
      const f = (window as any).__MOCK_FIXTURE__;
      const next = f.sessions.slice(0, 3);
      (window as any).__MOCK_SET_SESSIONS__(next);
    });
    await expect(page.getByTestId('session-row')).toHaveCount(3);
  });
});

test.describe('session-foundation: perf', () => {
  test('first session row is in the DOM within 2s of navigation', async ({ page }) => {
    const t0 = Date.now();
    await page.goto('/');
    await page.waitForSelector('[data-testid="session-row"]');
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeLessThan(2000);
    test.info().annotations.push({
      type: 'perf:firstPaintMs',
      description: String(elapsed),
    });
  });
});
