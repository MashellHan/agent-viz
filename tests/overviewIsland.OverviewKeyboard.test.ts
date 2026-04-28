import { describe, expect, it } from 'vitest';
import { decideOverviewKey } from '../src/replay/overview/OverviewKeyboard';

describe('decideOverviewKey', () => {
  const baseCtx = { overlayOpen: false, modalOpen: false, cardFocused: false };

  it('Escape with modal open → close-modal', () => {
    expect(decideOverviewKey('Escape', { ...baseCtx, modalOpen: true }).type).toBe('close-modal');
  });

  it('Escape with overlay (and no modal) → close-overlay', () => {
    expect(decideOverviewKey('Escape', { ...baseCtx, overlayOpen: true }).type).toBe('close-overlay');
  });

  it('Escape with no overlay/modal → blur-island', () => {
    expect(decideOverviewKey('Escape', baseCtx).type).toBe('blur-island');
  });

  it('Enter with focused card and no overlay → expand-focused', () => {
    expect(decideOverviewKey('Enter', { ...baseCtx, cardFocused: true }).type).toBe('expand-focused');
  });

  it('Space with focused card and no overlay → expand-focused', () => {
    expect(decideOverviewKey(' ', { ...baseCtx, cardFocused: true }).type).toBe('expand-focused');
  });

  it('Enter without focused card → noop', () => {
    expect(decideOverviewKey('Enter', baseCtx).type).toBe('noop');
  });

  it('Enter when overlay already open → noop', () => {
    expect(
      decideOverviewKey('Enter', { ...baseCtx, cardFocused: true, overlayOpen: true }).type,
    ).toBe('noop');
  });

  it('r when overlay open → open-in-replay', () => {
    expect(decideOverviewKey('r', { ...baseCtx, overlayOpen: true }).type).toBe('open-in-replay');
  });

  it('f when overlay open → focus-files', () => {
    expect(decideOverviewKey('f', { ...baseCtx, overlayOpen: true }).type).toBe('focus-files');
  });

  it('arbitrary keys → noop', () => {
    expect(decideOverviewKey('x', baseCtx).type).toBe('noop');
  });
});
