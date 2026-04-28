/**
 * OverviewEmptyState — rendered by the Overview page (⌘3) when no session
 * is selected in the sidebar. Pass A keeps this lightweight: friendly copy
 * + a directional pointer back to the sidebar. Designer's full chrome
 * (Solo-sized container with hero icon, KbdHints) lands in Pass B.
 */
export function OverviewEmptyState() {
  return (
    <div
      className="overview-empty-state"
      data-testid="overview-empty-state"
      role="status"
    >
      <div className="overview-empty-state__title t-display">
        Pick a session to see its agent topology
      </div>
      <div className="overview-empty-state__body t-body t-secondary">
        Select a session in the sidebar — the Overview will draw its main
        agent and any sub-agents it has dispatched.
      </div>
    </div>
  );
}
