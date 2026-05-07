/**
 * SubAgentTabs — WAI-ARIA tablist replacing the chip row in
 * <SubAgentRollup>.
 *
 * 4 tabs (left→right): Active · All · Done · Failed.
 * Default selected: Active (per main-agent-panel-clickable B2; the
 * store ships with `subAgentStatusFilter='active'`).
 *
 * Internal bucket model:
 *   - Active  → store filter 'active'
 *   - All     → store filter null
 *   - Done    → store filter 'done'
 *   - Failed  → store filter 'failed'  (the SubAgentCardList expands
 *                                       this filter to include 'stuck'
 *                                       per AC22)
 *
 * Counts: Active = raw active; All = subAgents.length; Done = raw done;
 * Failed = raw failed + raw stuck (AC16 + Q-DESIGN-3 unified count).
 *
 * Keyboard (manual activation, per Designer 02-design.md):
 *   - Left/Right cycle roving focus across enabled tabs (no activation).
 *   - Home/End jump to first/last enabled tab.
 *   - Space/Enter activate the focused tab.
 *   - Disabled tabs (count=0, not currently selected) are skipped.
 */
import { useCallback, useEffect, useRef } from 'react';
import { useReplayStore } from './store';

export type TabBucket = 'active' | 'all' | 'done' | 'failed';

export interface TabCounts {
  active: number;
  all: number;
  done: number;
  failed: number;
}

interface TabDef {
  key: TabBucket;
  label: string;
}

const TABS: TabDef[] = [
  { key: 'active', label: 'Active' },
  { key: 'all', label: 'All' },
  { key: 'done', label: 'Done' },
  { key: 'failed', label: 'Failed' },
];

/** Map a tab bucket → store filter value. */
export function bucketToFilter(
  b: TabBucket,
): 'active' | 'done' | 'failed' | null {
  return b === 'all' ? null : b;
}

/** Map current store filter value → which tab is selected. */
export function filterToBucket(
  f: 'active' | 'done' | 'failed' | 'stuck' | 'idle' | null,
): TabBucket {
  if (f === null) return 'all';
  if (f === 'active' || f === 'done' || f === 'failed') return f;
  // 'stuck' rolled into Failed; 'idle' bucketed under All (no idle tab
  // exists per AC13). Keep behaviour predictable for migrations.
  if (f === 'stuck') return 'failed';
  return 'all';
}

interface Props {
  counts: TabCounts;
  /** Optional id for the tabpanel (sub-agent card list) the tabs control. */
  controls?: string;
}

export function SubAgentTabs({ counts, controls }: Props) {
  const filter = useReplayStore((s) => s.subAgentStatusFilter);
  const setFilter = useReplayStore((s) => s.setSubAgentStatusFilter);

  const selected = filterToBucket(filter);
  const tablistRef = useRef<HTMLDivElement>(null);

  const isDisabled = useCallback(
    (b: TabBucket) => {
      // Active tab is NEVER auto-disabled (AC20). Selected tab is also
      // not disabled (so the user can always see/leave their selection).
      if (b === 'active') return false;
      if (b === selected) return false;
      return counts[b] === 0;
    },
    [counts, selected],
  );

  const activate = useCallback(
    (b: TabBucket) => {
      if (isDisabled(b)) return;
      setFilter(bucketToFilter(b));
    },
    [isDisabled, setFilter],
  );

  // Roving-tabIndex keyboard navigation (manual activation per WAI-ARIA APG).
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const enabled = TABS.filter((t) => !isDisabled(t.key));
      if (enabled.length === 0) return;
      const currentIdx = enabled.findIndex((t) => t.key === selected);
      const move = (next: number) => {
        const tabKey = enabled[next].key;
        const el = tablistRef.current?.querySelector<HTMLButtonElement>(
          `[data-testid="sub-agent-tab-${tabKey}"]`,
        );
        el?.focus();
      };
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        move((currentIdx + 1 + enabled.length) % enabled.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        move((currentIdx - 1 + enabled.length) % enabled.length);
      } else if (e.key === 'Home') {
        e.preventDefault();
        move(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        move(enabled.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        // Activation only fires when a tab itself is focused — handled
        // per-tab below in onKeyDown so we can prevent page-scroll on
        // Space. Fall through here.
      }
    },
    [isDisabled, selected],
  );

  // When the selected tab disappears (e.g., disabled because count→0
  // and not currently selected), no-op — selected tabs are always
  // enabled, so this can't strand the user. But we should ensure
  // tabIndex=0 lives only on the selected tab even after re-renders.
  useEffect(() => {
    /* no side effects; selected is derived synchronously above */
  }, [selected]);

  return (
    <div
      ref={tablistRef}
      role="tablist"
      aria-label="Sub-agent status filter"
      className="sub-agent-tabs"
      data-testid="sub-agent-tabs"
      onKeyDown={onKeyDown}
    >
      {TABS.map(({ key, label }) => {
        const isSelected = selected === key;
        const disabled = isDisabled(key);
        const count = counts[key];
        return (
          <button
            key={key}
            type="button"
            role="tab"
            data-testid={`sub-agent-tab-${key}`}
            data-bucket={key}
            aria-selected={isSelected}
            aria-disabled={disabled}
            aria-controls={controls}
            tabIndex={isSelected ? 0 : -1}
            disabled={disabled}
            className={`sub-agent-tab ${isSelected ? 'is-selected' : ''} ${
              disabled ? 'is-disabled' : ''
            }`}
            title={
              key === 'failed'
                ? 'Includes sub-agents currently classified as stuck.'
                : undefined
            }
            onClick={() => activate(key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate(key);
              }
            }}
          >
            <span className="sub-agent-tab-label">{label}</span>
            {' '}
            <span className="sub-agent-tab-count" aria-hidden="true">
              {count > 999 ? '999+' : count}
            </span>
            <span className="visually-hidden">
              {count} sub-agent{count === 1 ? '' : 's'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
