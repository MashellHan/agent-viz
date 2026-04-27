import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config for agent-viz QA.
 *
 * Drives the Vite dev server (port 1420) with mocked Tauri IPC. Tauri-shell
 * validation is performed manually via `screencapture` against the actual
 * `bun run tauri dev` window at milestone gates — see 04-qa-report.md.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /.*\.spec\.ts/,
  outputDir: './tests/e2e/results',
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'tests/e2e/report', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:1420',
    viewport: { width: 1280, height: 800 },
    video: 'on',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    colorScheme: 'dark',
  },
  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:1420',
    reuseExistingServer: true,
    timeout: 30_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
  projects: [
    {
      name: 'chromium-dark',
      use: { ...devices['Desktop Chrome'], colorScheme: 'dark' },
    },
  ],
});
