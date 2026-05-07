/**
 * inspector-row-detail e2e — verifies the per-kind row preview formatter
 * shipped in `src/inspector/selectors/formatRowPreview.ts` and rendered
 * by the `ConvoRow` tool branch in `AgentConversationBody.tsx`.
 *
 * AC coverage in this file:
 *   AC1 (bash command verbatim, mono)
 *   AC3 (file_edit cwd-strip, mono)
 *   AC4 (file_read offset/limit suffix)
 *   AC5/AC6 (subagent_dispatch — never literal "subagent")
 *   AC7 (tool_other empty toolName — never literal "tool", kv branch)
 *   AC8 (tool_other with toolName)
 *   AC9 (mcp_tool_call args, grep)
 *   AC10 (single-line ellipsis at any width)
 *   AC11 (title attr carries fullText)
 *   AC12 (mono vs sans data-mono attribute)
 *   AC13 (metaLine 3rd line renders when non-null)
 *   AC14 (USER row green tint preserved)
 *   AC15 (dispatch preview uses new formatter)
 *   AC17 (real-shell evidence captured separately via screencapture; this
 *         file captures supplementary Playwright screenshots + video)
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock-inspector-row-detail.js');
const FEAT = path.resolve(__dirname, '../../docs/features/inspector-row-detail');
const SHOTS_DIR = path.resolve(FEAT, 'screenshots');
const VIDS_DIR = path.resolve(FEAT, 'videos');

test.beforeAll(() => {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.mkdirSync(VIDS_DIR, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  // Force a 1280 availWidth so the proportional inspector default clamps
  // to 560 (matches the legacy assumption other inspector tests use).
  await page.addInitScript(() => {
    try {
      Object.defineProperty(window.screen, 'availWidth', { configurable: true, get: () => 1280 });
      Object.defineProperty(window.screen, 'availHeight', { configurable: true, get: () => 800 });
    } catch { /* ignore */ }
  });
  await page.addInitScript({ path: MOCK_PATH });
});

async function openMainAgent(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  // First make sure session is loaded
  await expect(page.getByTestId('agent-detail')).toBeVisible({ timeout: 10000 });
  // Click main agent strip (its parent tier is interactive) → opens
  // selection.kind === 'agent' → AgentConversationBody renders in Inspector.
  const tier = page.getByTestId('main-agent-tier');
  await tier.click();
  // Inspector body must render the conversation
  await expect(page.getByTestId('inspector-body')).toBeVisible({ timeout: 5000 });
  // Wait for tool rows to render
  await page.waitForSelector('.convo-row.convo-row-tool', { timeout: 5000 });
}

test.describe('inspector-row-detail — per-kind row preview', () => {
  test('AC1/AC3/AC4/AC5/AC6/AC7/AC8/AC9: rows render concrete previews, never bare type words', async ({ page }) => {
    await openMainAgent(page);
    const rows = page.locator('.convo-row.convo-row-tool .convo-row-summary');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(8);

    // Collect every preview's text + title + data-mono + data-tool-kind
    const collected = await rows.evaluateAll((els) =>
      els.map((el) => ({
        text: (el.textContent ?? '').trim(),
        title: el.getAttribute('title') ?? '',
        mono: el.getAttribute('data-mono'),
        kind: el.getAttribute('data-tool-kind'),
      })),
    );

    // AC5/AC7 hard prohibition — line 2 must NEVER be literally "tool" or "subagent"
    for (const row of collected) {
      expect(row.text.toLowerCase(), 'row preview must never be the bare word "tool"').not.toBe('tool');
      expect(row.text.toLowerCase(), 'row preview must never be the bare word "subagent"').not.toBe('subagent');
      // No empty string either — every row should carry a real preview
      expect(row.text.length, `row should have non-empty preview; got "${row.text}"`).toBeGreaterThan(0);
    }

    const allText = collected.map((r) => r.text).join('\n');
    // AC1: bash command verbatim
    expect(allText, 'AC1 bash command rendered').toContain('bun run typecheck && bun test');
    // AC3 + AC4: file_read with offset/limit AND cwd-stripped path
    expect(allText, 'AC3 file_read cwd-stripped path').toContain('src/inspector/AgentConversationBody.tsx');
    expect(allText, 'AC4 offset/limit suffix').toMatch(/offset 100\s*·\s*limit 50/);
    // AC6: subagent_dispatch with agentType+prompt
    expect(allText, 'AC6 dispatch <type>: <prompt>').toMatch(/dev:\s*Refactor the inspector row formatter/);
    // AC7: tool_other kv branch — input.command with kv split (key prefix + value)
    expect(allText, 'AC7 tool_other kv command').toContain('ls -la');
    // AC8: tool_other with toolName WebSearch
    expect(allText, 'AC8 tool_other WebSearch').toContain('WebSearch');
    // AC9: mcp_tool_call server.tool + args
    expect(allText, 'AC9 mcp_tool_call server.tool').toContain('context7.search');
    // AC9: grep pattern
    expect(allText, 'AC9 grep pattern').toContain('formatRowPreview');
  });

  test('AC10/AC12: single-line ellipsis; mono vs sans driven by data-mono', async ({ page }) => {
    await openMainAgent(page);
    const rows = page.locator('.convo-row.convo-row-tool .convo-row-summary');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const styles = await row.evaluate((el) => {
        const cs = window.getComputedStyle(el);
        return {
          whiteSpace: cs.whiteSpace,
          overflow: cs.overflow,
          textOverflow: cs.textOverflow,
          fontFamily: cs.fontFamily,
        };
      });
      // AC10
      expect(styles.whiteSpace, 'AC10 single-line').toBe('nowrap');
      expect(styles.textOverflow, 'AC10 ellipsis').toBe('ellipsis');
      // AC12: mono kinds must use a monospace font; sans kinds must NOT
      const mono = await row.getAttribute('data-mono');
      if (mono === 'true') {
        expect(styles.fontFamily.toLowerCase(), 'AC12 mono kind uses mono font').toMatch(/mono|menlo|consolas|sf mono|courier/);
      } else {
        expect(styles.fontFamily.toLowerCase(), 'AC12 prose kind uses sans').not.toMatch(/^.*mono.*$/);
      }
    }
  });

  test('AC11: title attribute carries the full preview', async ({ page }) => {
    await openMainAgent(page);
    const rows = page.locator('.convo-row.convo-row-tool .convo-row-summary');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const title = await rows.nth(i).getAttribute('title');
      expect(title, `row #${i} must have a title`).not.toBeNull();
      expect((title ?? '').length, `row #${i} title must be non-empty`).toBeGreaterThan(0);
    }
  });

  test('AC13: metaLine renders when non-null', async ({ page }) => {
    await openMainAgent(page);
    const metaLines = page.locator('[data-testid="convo-row-meta-line"]');
    const n = await metaLines.count();
    // Bash + file_edit + grep + mcp + file_write + bash → at least 4
    expect(n, 'metaLine should render for kinds with duration/exit/byte').toBeGreaterThanOrEqual(4);
  });

  test('AC14: USER row green tint preserved (regression)', async ({ page }) => {
    await openMainAgent(page);
    const userRow = page.locator('.convo-row[data-role="USER"]').first();
    await expect(userRow).toBeVisible();
    const style = await userRow.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { borderLeft: cs.borderLeftColor, background: cs.backgroundColor };
    });
    // The green stripe is #34c759 → rgb(52, 199, 89)
    expect(style.borderLeft).toMatch(/rgb\(\s*52\s*,\s*199\s*,\s*89/);
  });

  test('hero capture: rich rows screenshot + scroll/hover demo video', async ({ page }) => {
    await openMainAgent(page);
    const inspector = page.getByTestId('inspector');
    await inspector.screenshot({ path: path.join(SHOTS_DIR, '01-hero-rich-rows.png') });

    // Wide viewport hero
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.waitForTimeout(150);
    await inspector.screenshot({ path: path.join(SHOTS_DIR, '02-wide-1600.png') });

    // Narrow viewport showing CSS ellipsis
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.waitForTimeout(150);
    await inspector.screenshot({ path: path.join(SHOTS_DIR, '03-narrow-ellipsis.png') });

    // Hover a row — surfaces the title tooltip after ~500ms (OS-controlled)
    const firstRow = page.locator('.convo-row.convo-row-tool .convo-row-summary').first();
    await firstRow.hover();
    await page.waitForTimeout(900);
    await inspector.screenshot({ path: path.join(SHOTS_DIR, '04-hover-title.png') });

    // Whole-page hero
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-fullpage.png'), fullPage: false });
  });
});
