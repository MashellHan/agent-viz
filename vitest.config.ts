/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Vitest config — separated from vite.config.ts so the e2e Playwright
 * suite (tests/e2e/**) is excluded from the unit-test run.
 *
 * Owned by QA. Mirrors the `test` block previously embedded in
 * vite.config.ts, plus an explicit exclude.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    css: false,
    // Default vitest include is **/*.{test,spec}.?(c|m)[jt]s?(x). The
    // perf-monitoring Layer-3 benches use a `.bench.ts` suffix so they
    // are easy to grep / run separately (`bun run perf`). Add the pattern
    // here so `bun run test` and `bun run perf` (which scopes via path)
    // both discover them.
    include: [
      '**/*.{test,spec}.?(c|m)[jt]s?(x)',
      'tests/perf/*.bench.ts',
    ],
    exclude: ['node_modules', 'dist', 'tests/e2e/**', '.git'],
  },
});
