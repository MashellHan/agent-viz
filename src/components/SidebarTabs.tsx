/**
 * SidebarTabs — Active / Idle / Ended pill tabs at top of the sidebar.
 *
 * Pure presentational; the `tab` selection and live counts are owned by the
 * parent (App.tsx in iter-1) which derives counts via
 * `partitionSessionsByTab(sessions)` and persists the chosen tab to
 * localStorage.
 *
 * Spec ACs covered: AC1, AC2 (default value owned by parent), AC3, AC4
 * (re-render is one frame), AC5 (empty affordance lives in parent SessionList
 * filter — see App.tsx wiring).
 */
import type { SidebarTab } from '../replay/selectors/deriveSidebarTab';

interface Props {
  tab: SidebarTab;
  counts: Record<SidebarTab, number>;
  onChange: (t: SidebarTab) => void;
}

const TABS: ReadonlyArray<{ id: SidebarTab; label: string }> = [
  { id: 'active', label: 'Active' },
  { id: 'idle', label: 'Idle' },
  { id: 'ended', label: 'Ended' },
];

export function SidebarTabs({ tab, counts, onChange }: Props) {
  return (
    <div
      className="sidebar-tabs"
      role="tablist"
      aria-label="Session lifecycle filter"
      data-testid="sidebar-tabs"
    >
      {TABS.map((t) => {
        const selected = tab === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-label={t.label}
            data-testid={`sidebar-tab-${t.id}`}
            className={`sidebar-tab ${selected ? 'active' : ''}`}
            onClick={() => onChange(t.id)}
          >
            <span className="sidebar-tab-label">{t.label}</span>
            <span className="sidebar-tab-count t-micro">{counts[t.id]}</span>
          </button>
        );
      })}
    </div>
  );
}
