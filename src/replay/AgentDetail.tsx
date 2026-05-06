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
import { SubAgentRollup } from './SubAgentRollup';
import { SubAgentRosterStrip } from './SubAgentRosterStrip';
import { SubAgentCardList } from './SubAgentCardList';
import { FilesTouchedPanel } from './FilesTouchedPanel';
import { ActivityMiniStrip } from './ActivityMiniStrip';
import { deriveSubAgents } from './selectors/deriveSubAgents';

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
  const agentRoster = useReplayStore((s) => s.agentRoster);

  // Keyboard cascade — `f` focuses FilesTouchedPanel; `Esc` cascades
  // filter → selection → sidebar (clears nothing further).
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
        } else if (selectedId) {
          e.preventDefault();
          setSelectedSessionId(null);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, subAgentStatusFilter, setSelectedSessionId, setSubAgentStatusFilter]);

  const session = useMemo(
    () => (selectedId ? sessions.find((s) => s.id === selectedId) ?? null : null),
    [selectedId, sessions],
  );

  const spans = session ? spansBySession?.get(session.id) ?? [] : [];

  const subAgents = useMemo(
    () => (session ? deriveSubAgents(session, spans, now ?? Date.now()) : []),
    [session, spans, now],
  );

  if (!session) return null;

  return (
    <div className="agent-detail" data-testid="agent-detail">
      <SessionHeader session={session} spans={spans} />
      <MainAgentStrip session={session} spans={spans} now={now} />
      <CurrentActionBlock spans={spans} now={now} />
      <SubAgentRollup subAgents={subAgents} />
      <SubAgentRosterStrip
        roles={agentRoster}
        subAgents={subAgents}
        now={now ?? Date.now()}
      />
      <div className="agent-detail-cards" data-testid="agent-detail-cards">
        <SubAgentCardList
          subAgents={subAgents}
          now={now ?? Date.now()}
          onOpenReplay={onOpenSubAgentInReplay}
        />
      </div>
      <FilesTouchedPanel spans={spans} now={now ?? Date.now()} />
      <ActivityMiniStrip spans={spans} now={now ?? Date.now()} />
    </div>
  );
}
