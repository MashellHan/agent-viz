/**
 * AgentDetail — center-pane composition for the Agent Detail page.
 *
 * Mounts iff `useReplayStore.selectedSessionId` is non-null AND the
 * referenced session exists in the `sessions` prop. Renders nothing
 * otherwise — the parent (App.tsx) routes to the prior FlowCanvas when
 * the empty-state would otherwise show.
 *
 * Pass B surface:
 *   <SessionHeader/>
 *   <MainAgentStrip/>
 *   <SubAgentRollup/>
 *   <SubAgentCardList/>
 *
 * Pass C will add FilesTouchedPanel + ActivityMiniStrip below the card list.
 */
import { useEffect, useMemo } from 'react';
import type { Session, Span } from '../types/agent';
import { useReplayStore } from './store';
import { SessionHeader } from './SessionHeader';
import { MainAgentStrip } from './MainAgentStrip';
import { CurrentActionBlock } from './CurrentActionBlock';
import { MainAgentTier } from './MainAgentTier';
import { SubAgentsTier } from './SubAgentsTier';
import { SubAgentRollup } from './SubAgentRollup';
import { SubAgentRosterStrip } from './SubAgentRosterStrip';
import { SubAgentCardList } from './SubAgentCardList';
import { FilesTouchedPanel } from './FilesTouchedPanel';
import { ActivityMiniStrip } from './ActivityMiniStrip';
import { deriveSubAgents } from './selectors/deriveSubAgents';
import { deriveSidebarTab, type SidebarTab } from './selectors/deriveSidebarTab';
import { useChildSessionPreloader } from './useChildSessionPreloader';

const TAB_LABEL: Record<SidebarTab, string> = {
  active: 'ACTIVE',
  idle: 'IDLE',
  ended: 'ENDED',
};

interface Props {
  sessions: Session[];
  /**
   * Optional pre-fetched span cache keyed by sessionId. When omitted, the
   * Header / Strip render with [] (cwd-fallback titles, em-dash intent),
   * which is acceptable until App.tsx wires the cache.
   */
  spansBySession?: Map<string, Span[]>;
  /** Click-handler for "Open in Replay" on a sub-agent card. */
  onOpenSubAgentInReplay?: (subAgentId: string) => void;
  /** Override "now" for deterministic tests. */
  now?: number;
}

export function AgentDetail({
  sessions,
  spansBySession,
  onOpenSubAgentInReplay,
  now,
}: Props) {
  const selectedId = useReplayStore((s) => s.selectedSessionId);
  const setSelectedSessionId = useReplayStore((s) => s.setSelectedSessionId);
  const subAgentStatusFilter = useReplayStore((s) => s.subAgentStatusFilter);
  const setSubAgentStatusFilter = useReplayStore((s) => s.setSubAgentStatusFilter);
  const selection = useReplayStore((s) => s.selection);
  const setSelection = useReplayStore((s) => s.setSelection);
  const agentRoster = useReplayStore((s) => s.agentRoster);

  // Keyboard cascade — `f` focuses FilesTouchedPanel; `Esc` cascades
  // filter → agent-selection → sidebar (clears nothing further).
  //
  // iter-3 (AC14): the agent-selection clear must fire on this surface
  // because <AgentDetail> is what's mounted when centerMode='replay' AND
  // selectedSessionId is set — i.e. the actual user path. ReplayShell's
  // identical cascade (iter-2) only runs when no session is selected;
  // we keep both as defense-in-depth (different mount conditions).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === 'f' && !e.shiftKey) {
        const panel = document.querySelector<HTMLElement>(
          '[data-testid="files-touched-panel"]',
        );
        if (panel) {
          e.preventDefault();
          panel.focus();
          panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } else if (e.key === 'Escape') {
        if (subAgentStatusFilter) {
          e.preventDefault();
          setSubAgentStatusFilter(null);
        } else if (selection?.kind === 'agent') {
          // AC14 (iter-3): clear agent selection before falling through
          // to selectedSessionId clear. This branch is the user-visible
          // surface — ReplayShell's twin branch only fires when no
          // session is selected.
          e.preventDefault();
          setSelection(null);
        } else if (selectedId) {
          e.preventDefault();
          setSelectedSessionId(null);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    selectedId,
    subAgentStatusFilter,
    selection,
    setSelectedSessionId,
    setSubAgentStatusFilter,
    setSelection,
  ]);

  const session = useMemo(
    () => (selectedId ? sessions.find((s) => s.id === selectedId) ?? null : null),
    [selectedId, sessions],
  );

  const spans = session ? spansBySession?.get(session.id) ?? [] : [];

  // Iter-2 (B1+B2 fix): eagerly preload live sub-agent child sessions into
  // the replay store so deriveCurrentActionDisplay's `parent-drilled` branch
  // and the role-card body's terminal-style action both resolve. Without
  // this, App.tsx's `spansBySession` only carries the parent and child
  // selectors fall through to the dispatch-prompt fallback.
  useChildSessionPreloader(session?.id ?? null, spans, now);

  // Merge any preloaded child-session spans into the array passed to
  // deriveSubAgents. deriveSubAgents groups child spans by sessionId
  // (line 104 in deriveSubAgents.ts), so adding the in-store child spans
  // here is sufficient for the active role-card body to surface the
  // child's most-recent action instead of the dispatch span.
  const mergedSpans = useMemo(() => {
    if (!session || !spansBySession) return spans;
    const childIds = new Set<string>();
    for (const sp of spans) {
      if (sp.action.kind === 'subagent_dispatch' && sp.action.childSessionId) {
        childIds.add(sp.action.childSessionId);
      }
    }
    if (childIds.size === 0) return spans;
    const out = spans.slice();
    for (const cid of childIds) {
      const childSpans = spansBySession.get(cid);
      if (childSpans && childSpans.length > 0) {
        out.push(...childSpans);
      }
    }
    return out;
  }, [session, spans, spansBySession]);

  const subAgents = useMemo(
    () => (session ? deriveSubAgents(session, mergedSpans, now ?? Date.now()) : []),
    [session, mergedSpans, now],
  );

  if (!session) return null;

  const tab = deriveSidebarTab(session);
  const headerBadge = (
    <span
      className={`main-agent-status badge badge-${tab}`}
      data-testid="main-agent-status"
      data-tab={tab}
      aria-label={`main agent ${tab}`}
    >
      <span className="t-micro badge-label">{TAB_LABEL[tab]}</span>
    </span>
  );

  return (
    <div className="agent-detail" data-testid="agent-detail">
      <SessionHeader session={session} spans={spans} />
      <MainAgentTier headerBadge={headerBadge} sessionId={session.id}>
        <MainAgentStrip session={session} spans={spans} now={now} insideTier />
        <CurrentActionBlock
          spans={spans}
          now={now}
          spansBySession={spansBySession}
          parentSessionId={session.id}
        />
      </MainAgentTier>
      <SubAgentsTier>
        <SubAgentRollup subAgents={subAgents} />
        <SubAgentRosterStrip
          roles={agentRoster}
          subAgents={subAgents}
          now={now ?? Date.now()}
        />
        <SubAgentCardList
          subAgents={subAgents}
          now={now ?? Date.now()}
          onOpenReplay={onOpenSubAgentInReplay}
        />
      </SubAgentsTier>
      <FilesTouchedPanel spans={spans} now={now ?? Date.now()} />
      <ActivityMiniStrip spans={spans} now={now ?? Date.now()} />
    </div>
  );
}
