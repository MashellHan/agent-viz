/**
 * <EndedBanner> — cockpit-level "session has ended" affordance (AC26).
 *
 * Spec § 4.7 + design § 7 row 4: when the attached session has ended (no
 * live tail; all agents exited or activity quiet > 90 s), swap the LIVE pill
 * to ENDED and surface a one-click jump to ⌘2 Replay with the same session
 * pre-selected.
 *
 * Click handler is supplied by <App> (see `LiveFlowShell.onJumpToReplay`),
 * which already owns the centerMode state. The session selection persists
 * via `useReplayStore.selectedSessionId`, so Replay opens on the same
 * session by construction.
 */
interface Props {
  lastActivityAt: number;
  now: number;
  /** Switch the cockpit's centerMode to 'replay'. Optional so tests / Storybook
   *  can render the banner without wiring the App callback. */
  onJumpToReplay?: () => void;
}

function fmtRel(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ago`;
}

export function EndedBanner({ lastActivityAt, now, onJumpToReplay }: Props) {
  const handleClick = () => {
    if (onJumpToReplay) onJumpToReplay();
  };
  const since = lastActivityAt > 0 ? fmtRel(now - lastActivityAt) : 'just now';
  return (
    <div
      className="live-ended-banner"
      data-testid="live-ended-banner"
      role="status"
      aria-live="polite"
    >
      <span className="live-ended-banner-copy t-body">
        This session ended {since}. View the full history in Replay.
      </span>
      <span className="live-ended-banner-spacer" />
      <button
        type="button"
        className="live-ended-banner-cta"
        data-testid="live-ended-banner-cta"
        onClick={handleClick}
        aria-label="Open this session in Replay (Cmd-2)"
      >
        Open in Replay (⌘2) →
      </button>
    </div>
  );
}
