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
    exclude: ['node_modules', 'dist', 'tests/e2e/**', '.git'],
  },
});
