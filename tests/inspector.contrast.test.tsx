/**
 * inspector-agent-conversation iter-5 — body-text contrast fix.
 *
 * Bug: the inspector forces a dark background (#0E1B1F) regardless of the
 * global theme. In light mode, semantic text tokens like `--text-primary`
 * resolve to near-black (#18181b), making body text invisible against the
 * dark inspector chrome.
 *
 * Fix: scope a token override on `.inspector` (and `.inspector-rail`) so
 * descendants always see dark-mode text values, no matter the global
 * theme. We assert the CSS rule exists by reading the inspector.css file
 * directly (vitest is configured with `css: false`, so getComputedStyle
 * cannot resolve CSS variables across imported stylesheets).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CSS = readFileSync(
  resolve(__dirname, '../src/inspector/inspector.css'),
  'utf8',
);

describe('inspector contrast — light-mode text token override', () => {
  it('.inspector rule overrides --text-primary to a near-white value', () => {
    // Match an `.inspector { ... --text-primary: #f...; ... }` rule.
    const block = CSS.match(/\.inspector\s*\{[^}]*\}/g);
    expect(block, '.inspector rule must exist').toBeTruthy();
    const all = (block ?? []).join('\n');
    // Must redefine --text-primary inside the inspector scope to a near-white.
    expect(all).toMatch(/--text-primary:\s*#[eEfF]/);
  });

  it('.inspector rule also overrides --text-body and --text-secondary so meta lines stay legible', () => {
    const block = CSS.match(/\.inspector\s*\{[^}]*\}/g);
    const all = (block ?? []).join('\n');
    // body should be near-white-ish (>= #c8). secondary can be a mid gray
    // (>= #9c). Both must be overridden inside the inspector so that
    // metadata is legible regardless of global theme.
    expect(all).toMatch(/--text-body:\s*#/);
    expect(all).toMatch(/--text-secondary:\s*#/);
  });

  it('.convo-row-text and .convo-row-summary still target a primary text token', () => {
    expect(CSS).toMatch(/\.convo-row-text\s*\{[^}]*color:\s*var\(--text-primary\)/);
    expect(CSS).toMatch(/\.convo-row-summary\s*\{[^}]*color:\s*var\(--text-primary\)/);
  });

  it('inspector rail also gets the token override (for the collapsed rail view)', () => {
    // Either a separate .inspector-rail rule with the override, or a
    // grouped selector `.inspector, .inspector-rail { ... }`.
    const grouped = /\.inspector\s*,\s*\.inspector-rail\s*\{[^}]*--text-primary/.test(CSS);
    const standalone = /\.inspector-rail\s*\{[^}]*--text-primary:\s*#[eEfF]/.test(CSS);
    expect(grouped || standalone).toBe(true);
  });
});
