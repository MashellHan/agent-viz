/**
 * SubAgentCardList — vertical stack of SubAgentCards with optional
 * virtualization.
 *
 * Strategy:
 *   - count ≤ VIRT_THRESHOLD (8): render inline as a plain div list. Cheap,
 *     keeps the DOM trivially testable, no virtualizer overhead.
 *   - count > VIRT_THRESHOLD: switch to `@tanstack/react-virtual`'s
 *     `useVirtualizer` (already a project dep — see TimelineView.tsx). This
 *     matches the established codebase pattern; we deliberately do NOT pull
 *     in `react-window` despite the design spec's mention, to avoid adding a
 *     redundant dependency. (See 03-tech.md.)
 *
 * Filtering: reads `subAgentStatusFilter` from the replay store and slices
 * the list. Filter changes do not unmount-remount the virtualizer (same
 * scroll element ref).
 */
import { useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useReplayStore } from './store';
import { SubAgentCard, type TitleSource } from './SubAgentCard';
import type { SubAgentDerived } from './selectors/deriveSubAgents';
const VIRT_THRESHOLD = 8;
const ESTIMATED_CARD_HEIGHT = 156; // 124 px card + 12 px gap + slack
const GAP_PX = 12;

interface Props {
  subAgents: SubAgentDerived[];
  now: number;
  onOpenReplay?: (id: string) => void;
  /** Optional per-id title-source map (from deriveSubAgents extension). */
  titleSourceById?: Map<string, TitleSource>;
}

export function SubAgentCardList({
  subAgents,
  now,
  onOpenReplay,
  titleSourceById,
}: Props) {
  const filter = useReplayStore((s) => s.subAgentStatusFilter);
  const setSelection = useReplayStore((s) => s.setSelection);
  const selection = useReplayStore((s) => s.selection);
  const selectedAgentId =
    selection?.kind === 'agent' ? selection.agentId : null;
  const onSelect = (id: string) => {
    const sa = subAgents.find((s) => s.id === id);
    if (!sa) return;
    // Spans for this sub-agent live in the parent session's span list (it
    // owns the dispatch span); the body resolves child-session spans via
    // the dispatch's childSessionId. So scope to parent sessionId.
    const parentSessionId = sa.spans[0]?.sessionId ?? id;
    setSelection({ kind: 'agent', sessionId: parentSessionId, agentId: id });
  };

  const visible = useMemo(
    () => {
      if (!filter) return subAgents;
      // main-agent-panel-clickable B2 (AC22): the Failed tab merges
      // 'stuck' under 'failed' — the filter predicate must mirror the
      // tab's visual rollup. Active/Done remain literal-status matches.
      if (filter === 'failed') {
        return subAgents.filter(
          (s) => s.status === 'failed' || s.status === 'stuck',
        );
      }
      return subAgents.filter((s) => s.status === filter);
    },
    [filter, subAgents],
  );

  if (visible.length === 0) {
    // main-agent-panel-clickable B2 (AC21): per-tab empty-state copy.
    // Active is the default tab; the Done/Failed copy reads as a
    // neutral status report rather than a "switch tabs" CTA. The
    // original "No Task sub-agents have been dispatched yet." copy is
    // preserved for the cold-start case (no dispatches yet) regardless
    // of the active tab.
    let copy: string;
    if (subAgents.length === 0) {
      copy = 'No Task sub-agents have been dispatched yet.';
    } else if (filter === 'active') {
      copy =
        'No sub-agents are active right now. Switch to All or Done to review history.';
    } else if (filter === 'done') {
      copy = 'No sub-agents have completed yet.';
    } else if (filter === 'failed') {
      copy = 'No failures or stuck sub-agents.';
    } else {
      copy = 'No sub-agents match this filter.';
    }
    return (
      <div
        className="sub-agent-card-list-empty sub-agent-card-list-empty-quiet t-meta t-secondary"
        data-testid="sub-agent-card-list-empty"
      >
        {copy}
      </div>
    );
  }

  if (visible.length <= VIRT_THRESHOLD) {
    return (
      <div className="sub-agent-card-list" data-testid="sub-agent-card-list" id="sub-agent-card-list" role="tabpanel">
        {visible.map((sa) => (
          <SubAgentCard
            key={sa.id}
            subAgent={sa}
            now={now}
            titleSource={titleSourceById?.get(sa.id)}
            onOpenReplay={onOpenReplay}
            onSelect={onSelect}
            selected={selectedAgentId === sa.id}
          />
        ))}
      </div>
    );
  }

  return (
    <SubAgentCardListVirtualized
      visible={visible}
      now={now}
      onOpenReplay={onOpenReplay}
      titleSourceById={titleSourceById}
      onSelect={onSelect}
      selectedAgentId={selectedAgentId}
    />
  );
}

interface VirtProps {
  visible: SubAgentDerived[];
  now: number;
  onOpenReplay?: (id: string) => void;
  titleSourceById?: Map<string, TitleSource>;
  onSelect?: (id: string) => void;
  selectedAgentId?: string | null;
}

function SubAgentCardListVirtualized({
  visible,
  now,
  onOpenReplay,
  titleSourceById,
  onSelect,
  selectedAgentId,
}: VirtProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({
    count: visible.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ESTIMATED_CARD_HEIGHT,
    overscan: 4,
  });
  return (
    <div
      ref={parentRef}
      className="sub-agent-card-list sub-agent-card-list-virtualized"
      data-testid="sub-agent-card-list-virtualized"
      role="list"
    >
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((it) => {
          const sa = visible[it.index];
          return (
            <div
              key={sa.id}
              data-virt-index={it.index}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                transform: `translateY(${it.start}px)`,
                paddingBottom: GAP_PX,
              }}
            >
              <SubAgentCard
                subAgent={sa}
                now={now}
                titleSource={titleSourceById?.get(sa.id)}
                onOpenReplay={onOpenReplay}
                onSelect={onSelect}
                selected={selectedAgentId === sa.id}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
