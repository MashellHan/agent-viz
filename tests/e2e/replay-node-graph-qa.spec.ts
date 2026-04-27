/**
 * QA validation suite for replay-node-graph (iter1).
 *
 * Drives the same Vite-served React bundle that the Tauri webview loads,
 * via the Tauri-IPC mock. Real-shell screenshots taken separately by QA
 * are the primary evidence; this suite is supplementary AC verification +
 * stress test capture.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_PATH = path.resolve(__dirname, 'fixtures/init-mock.js');
const SHOTS = path.resolve(__dirname, '../../docs/features/replay-node-graph/screenshots');

async function focusBody(page: import('@playwright/test').Page) {
  await page.locator('body').click({ position: { x: 5, y: 5 } });
}

test.describe('replay-node-graph: AC verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript({ path: MOCK_PATH });
  });

  test('AC1+AC10: Replay shell mounts and renders first frame', async ({ page }) => {
    const t0 = Date.now();
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]', { timeout: 5000 });
    await page.waitForSelector('[data-testid=timeline-view]', { timeout: 5000 });
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeLessThan(5000);
    const rows = await page.locator('[data-testid=timeline-row]').count();
    expect(rows).toBeGreaterThan(0);
  });

  test('AC3+AC4: ←/→ step ±1 frame', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]');
    await focusBody(page);
    await page.waitForTimeout(100);
    const initial = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    const after = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
    expect(Number(after)).toBeGreaterThan(Number(initial ?? 0));
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
    const back = await page.locator('[data-testid=timeline-row][data-playhead=true]').first().getAttribute('data-frame');
    expect(Number(back)).toBe(Number(after) - 1);
  });

  test('AC5: number keys 1–5 set speed presets', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]');
    await focusBody(page);
    await page.keyboard.press('5'); // → 8×
    await page.waitForTimeout(150);
    const isActive = await page.locator('[data-testid=speed-8]').evaluate((el) => el.classList.contains('active'));
    expect(isActive).toBe(true);
  });

  test('AC15+AC18: clicking a file_edit row opens drawer with diff body', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]');
    const editRow = page.locator('[data-testid=timeline-row][data-kind=file_edit]').first();
    await editRow.scrollIntoViewIfNeeded();
    await editRow.click();
    await page.waitForSelector('[data-testid=node-drawer]', { timeout: 3000 });
    await page.waitForSelector('[data-testid=file-edit-body]', { timeout: 3000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, 'qa-drawer-file-edit.png'), fullPage: false });
  });

  test('AC22+AC24: / opens search overlay; results appear', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]');
    await focusBody(page);
    await page.waitForTimeout(150);
    await page.keyboard.press('/');
    await page.waitForSelector('[data-testid=search-overlay]', { timeout: 3000 });
    await page.locator('[data-testid=search-input]').fill('lexer');
    await page.waitForTimeout(250);
    const results = await page.locator('[data-testid=search-result]').count();
    expect(results).toBeGreaterThan(0);
  });

  test('AC35+AC36: T key toggles Timeline ⇄ Graph', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=timeline-view]');
    await focusBody(page);
    await page.keyboard.press('t');
    await page.waitForSelector('[data-testid=graph-view]', { timeout: 3000 });
    await page.keyboard.press('t');
    await page.waitForSelector('[data-testid=timeline-view]', { timeout: 3000 });
  });

  test('Showcase: capture hero shots — Timeline, Graph, Drawer', async ({ page }) => {
    await page.goto('/?mode=replay');
    await page.waitForSelector('[data-testid=replay-shell]');
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, 'qa-hero-timeline.png'), fullPage: false });
    await focusBody(page);
    await page.keyboard.press('t');
    await page.waitForSelector('[data-testid=graph-view]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SHOTS, 'qa-hero-graph.png'), fullPage: false });
    await page.keyboard.press('t');
    await page.waitForSelector('[data-testid=timeline-view]');
    const editRow = page.locator('[data-testid=timeline-row][data-kind=file_edit]').first();
    await editRow.click();
    await page.waitForSelector('[data-testid=node-drawer]');
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, 'qa-hero-drawer-open.png'), fullPage: false });
  });
});

test.describe('replay-node-graph: stress test (large session fallback)', () => {
  test('Graph view renders 3000-span synthetic session via vertical-strip fallback', async ({ page }) => {
    await page.addInitScript({ path: MOCK_PATH });
    await page.addInitScript(() => {
      const N = 3000;
      const sid = '99999999-9999-9999-9999-999999999999';
      const now = Date.now();
      const spans: any[] = [];
      for (let i = 0; i < N; i += 1) {
        spans.push({
          id: `bigspan-${i}`,
          sessionId: sid,
          timestamp: now - (N - i) * 1000,
          isSidechain: false,
          durationMs: 10,
          action: i % 4 === 0
            ? { kind: 'user_message', text: `msg ${i}`, isMeta: false }
            : i % 4 === 1
              ? { kind: 'assistant_text', text: `reply ${i}` }
              : i % 4 === 2
                ? { kind: 'bash', command: `echo ${i}`, exitCode: 0, stdout: '', timedOut: false }
                : { kind: 'file_read', filePath: `/tmp/f${i}.txt`, offset: 1, limit: 10, bytesReturned: 100 },
          raw: {},
        });
      }
      const f = (window as any).__MOCK_FIXTURE__;
      f.sessions.unshift({
        id: sid, source: 'claude-code',
        cwd: '/Users/dev/big', gitBranch: 'main',
        startedAt: now - N * 1000, lastActivityAt: now,
        spanCount: N, unparsedCount: 0,
        filePath: `/Users/dev/.claude/projects/big/${sid}.jsonl`,
        jsonlVersion: '2.1.89',
      });
      f.spansBySession[sid] = spans;
    });
    await page.goto('/?mode=replay&view=graph');
    await page.waitForSelector('[data-testid=graph-view]', { timeout: 10000 });
    await page.waitForTimeout(2000);
    const singlePass = await page.locator('[data-testid=graph-view]').getAttribute('data-single-pass');
    expect(singlePass).toBe('true');
    const nodeCount = await page.locator('.react-flow__node').count();
    expect(nodeCount).toBeGreaterThan(0);
    const minimapBg = await page.evaluate(() => {
      const mm = document.querySelector('.react-flow__minimap');
      if (!mm) return null;
      return getComputedStyle(mm as HTMLElement).backgroundColor;
    });
    expect(minimapBg).not.toBe('rgb(255, 255, 255)');
    await page.screenshot({ path: path.join(SHOTS, 'qa-graph-large-session.png'), fullPage: false });
  });
});
