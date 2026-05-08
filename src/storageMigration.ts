/**
 * One-shot rename of legacy `agent-viz.*` localStorage keys to `agenthub.*`.
 *
 * Runs once at module evaluation (App.tsx imports this for side-effect).
 * Idempotent: if the new key already exists, the legacy key is just dropped.
 * The new prefix is the source of truth from this commit forward.
 */
export function migrateLegacyStorageKeys(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const legacyKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('agent-viz.')) legacyKeys.push(k);
    }
    for (const oldKey of legacyKeys) {
      const newKey = 'agenthub.' + oldKey.slice('agent-viz.'.length);
      if (localStorage.getItem(newKey) === null) {
        const v = localStorage.getItem(oldKey);
        if (v !== null) localStorage.setItem(newKey, v);
      }
      localStorage.removeItem(oldKey);
    }
  } catch {
    /* quota / disabled — ignore */
  }
}
