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
// Iter-3: SidebarTabId (the merged Live/Ended IDs used by App.tsx) is
// declared locally here, mirroring the local adapter in App.tsx. Kept
// out of `deriveSidebarTab.ts` per reviewer iter-2 B1 (out-of-scope).
type SidebarTabId = 'live' | 'ended';

interface Props {
  tab: SidebarTabId;
  counts: Record<SidebarTabId, number>;
  /** Lifecycle breakdown rendered inside the Live pill (e.g. "3 + 12"). */
  liveBreakdown?: { active: number; idle: number };
  onChange: (t: SidebarTabId) => void;
}

const TABS: ReadonlyArray<{ id: SidebarTabId; label: string }> = [
  { id: 'live', label: 'Live' },
  { id: 'ended', label: 'Ended' },
];

export function SidebarTabs({ tab, counts, liveBreakdown, onChange }: Props) {
  return (
    <div
      className="sidebar-tabs"
      role="tablist"
      aria-label="Session lifecycle filter"
      data-testid="sidebar-tabs"
    >
      {TABS.map((t) => {
        const selected = tab === t.id;
        const showBreakdown = t.id === 'live' && liveBreakdown;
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
            <span className="sidebar-tab-count t-micro">
              {showBreakdown
                ? `${liveBreakdown!.active} + ${liveBreakdown!.idle}`
                : counts[t.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
