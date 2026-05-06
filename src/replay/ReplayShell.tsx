/**
 * ReplayShell — root composer for the Replay canvas. Mounts:
 *   - useReplayTick (rAF play loop)
 *   - ReplayToolbar
 *   - FlowView | TimelineView | GraphView (per store.view)
 *   - NodeDetailDrawer (right-pane in replay mode)
 *   - SearchBar overlay
 *   - keyboard shortcuts (iter-2: F/T/G discrete view keys, 1..6 speeds, 0 restart)
 *
 * Cross-session navigation: when the drawer's "Open child session" button
 * fires, ReplayShell uses props.onOpenChild to fetch the child's spans and
 * push a breadcrumb.
 */
import { lazy, Suspense, useCallback, useEffect } from 'react';
import { ReplayToolbar } from './ReplayToolbar';
import { TimelineView } from './TimelineView';
import { GraphView } from './GraphView';
import { NodeDetailDrawer } from './NodeDetailDrawer';
import { SearchBar } from './SearchBar';
import { useActiveFrames, useReplayStore, useReplayTick } from './store';
import { SPEED_PRESETS, type Speed } from './frame';

const FlowView = lazy(() => import('./flow/FlowView'));

interface Props {
  /** Resolve a sessionId → spans (used when navigating into a child agent). */
  onOpenChildSession?: (sessionId: string) => Promise<{ label: string; frames: any[] } | null>;
}

export function ReplayShell({ onOpenChildSession }: Props) {
  useReplayTick();
  const view = useReplayStore((s) => s.view);
  const togglePlay = useReplayStore((s) => s.togglePlay);
  const stepFrame = useReplayStore((s) => s.stepFrame);
  const setSpeed = useReplayStore((s) => s.setSpeed);
  const setView = useReplayStore((s) => s.setView);
  const setCurrentFrame = useReplayStore((s) => s.setCurrentFrame);
  const openSearch = useReplayStore((s) => s.openSearch);
  const closeSearch = useReplayStore((s) => s.closeSearch);
  const searchOpen = useReplayStore((s) => s.searchOpen);
  const drawerOpen = useReplayStore((s) => s.drawerOpen);
  const setSelected = useReplayStore((s) => s.setSelected);
  const addBookmark = useReplayStore((s) => s.addBookmark);
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const toggleAutoFollow = useReplayStore((s) => s.toggleAutoFollow);
  const toggleDrawer = useReplayStore((s) => s.toggleDrawer);
  const setDensity = useReplayStore((s) => s.setDensity);
  const density = useReplayStore((s) => s.density);
  const breadcrumb = useReplayStore((s) => s.breadcrumb);
  const popBreadcrumb = useReplayStore((s) => s.popBreadcrumb);
  const selection = useReplayStore((s) => s.selection);
  const setSelection = useReplayStore((s) => s.setSelection);
  const _activeSessionId = useReplayStore((s) => s.activeSessionId);
  void _activeSessionId;
  const frames = useActiveFrames();

  void onOpenChildSession;

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignore when typing into an input/textarea.
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        // Esc handled inside SearchBar already, but allow global Esc through.
        if (e.key !== 'Escape') return;
      }
      const k = e.key;
      if (k === ' ' || k === 'Spacebar') {
        e.preventDefault();
        togglePlay();
      } else if (k === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(e.shiftKey ? -10 : -1);
      } else if (k === 'ArrowRight') {
        e.preventDefault();
        stepFrame(e.shiftKey ? 10 : 1);
      } else if (k >= '1' && k <= '6') {
        const idx = Number(k) - 1;
        const sp = SPEED_PRESETS[idx];
        if (sp != null) {
          e.preventDefault();
          setSpeed(sp as Speed);
        }
      } else if (k === '0') {
        e.preventDefault();
        setCurrentFrame(0);
      } else if (k.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setView('flow');
      } else if (k.toLowerCase() === 't') {
        e.preventDefault();
        setView('timeline');
      } else if (k.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setView('graph');
      } else if (k === '/' || ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'f')) {
        e.preventDefault();
        openSearch();
      } else if (k.toLowerCase() === 'b' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        addBookmark(currentFrame, `Frame ${currentFrame + 1}`);
      } else if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'b') {
        e.preventDefault();
        toggleDrawer();
      } else if (k.toLowerCase() === 'l' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        toggleAutoFollow();
      } else if (k === '[') {
        e.preventDefault();
        setDensity(density === 'roomy' ? 'default' : 'compact');
      } else if (k === ']') {
        e.preventDefault();
        setDensity(density === 'compact' ? 'default' : 'roomy');
      } else if (k === 'Escape') {
        // Cascading close: search → drawer → breadcrumb pop → agent selection.
        if (searchOpen) {
          e.preventDefault();
          closeSearch();
        } else if (drawerOpen) {
          e.preventDefault();
          setSelected(null);
        } else if (breadcrumb.length > 1) {
          e.preventDefault();
          popBreadcrumb();
        } else if (selection?.kind === 'agent') {
          // AC14: Esc clears agent selection back to InspectorEmpty.
          e.preventDefault();
          setSelection(null);
        }
      } else if (k === 'Backspace' && breadcrumb.length > 1) {
        e.preventDefault();
        popBreadcrumb();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    togglePlay,
    stepFrame,
    setSpeed,
    setView,
    setCurrentFrame,
    openSearch,
    closeSearch,
    searchOpen,
    drawerOpen,
    setSelected,
    addBookmark,
    currentFrame,
    toggleAutoFollow,
    toggleDrawer,
    setDensity,
    density,
    breadcrumb.length,
    popBreadcrumb,
    selection,
    setSelection,
  ]);

  if (frames.length === 0) {
    return (
      <div className="replay-shell" data-testid="replay-shell-empty">
        <div className="node-drawer-empty">No frames yet for this session.</div>
      </div>
    );
  }

  return (
    <div className="replay-shell" data-testid="replay-shell">
      <ReplayToolbar />
      <div className="replay-canvas">
        {view === 'flow' ? (
          <Suspense fallback={<div className="flow-loading" data-testid="flow-loading" />}>
            <FlowView />
          </Suspense>
        ) : view === 'timeline' ? (
          <TimelineView />
        ) : (
          <GraphView />
        )}
        <SearchBar />
      </div>
    </div>
  );
}

/** Convenience: the right-side drawer wired to ReplayShell's child-nav handler. */
export function ReplayDrawerHost({
  onOpenChildSession,
}: {
  onOpenChildSession?: (sessionId: string) => Promise<{ label: string; frames: any[] } | null>;
}) {
  const setFrames = useReplayStore((s) => s.setFrames);
  const pushBreadcrumb = useReplayStore((s) => s.pushBreadcrumb);
  const handleNavigateChild = useCallback(
    async (childSessionId: string, label: string) => {
      if (!onOpenChildSession) return;
      const child = await onOpenChildSession(childSessionId);
      if (!child) return;
      setFrames(childSessionId, child.frames);
      pushBreadcrumb({ sessionId: childSessionId, label: child.label || label });
      useReplayStore.setState({ activeSessionId: childSessionId, currentFrame: 0, selectedSpanId: null, drawerOpen: false });
    },
    [onOpenChildSession, setFrames, pushBreadcrumb],
  );
  return <NodeDetailDrawer onNavigateChild={handleNavigateChild} />;
}
