import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// React Flow uses ResizeObserver / DOMMatrixReadOnly which jsdom lacks.
// Polyfill minimally so component-level GraphView tests can mount.
if (typeof globalThis.ResizeObserver === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-extraneous-class
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
}
if (typeof (globalThis as unknown as { DOMMatrixReadOnly?: unknown }).DOMMatrixReadOnly === 'undefined') {
  class DMR {
    m22 = 1;
    constructor(_t?: string) {}
  }
  (globalThis as unknown as { DOMMatrixReadOnly: typeof DMR }).DOMMatrixReadOnly = DMR;
}

// Stub Tauri's IPC + event APIs for unit tests; component-level tests don't
// need a real backend, they assert rendering behaviour.
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async () => []),
}));
vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(async () => () => {}),
}));

// jsdom doesn't compute layout — TanStack Virtual measures the scroll
// element via getBoundingClientRect. Give it a non-zero size so virtualized
// rows actually render under test.
if (typeof Element !== 'undefined') {
  const orig = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const r = orig.call(this) as DOMRect;
    return {
      ...r,
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON() {
        return {};
      },
    };
  };
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return 600;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get() {
      return 800;
    },
  });
}

