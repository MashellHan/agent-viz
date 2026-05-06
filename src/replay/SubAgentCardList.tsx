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

  const visible = useMemo(
    () => (filter ? subAgents.filter((s) => s.status === filter) : subAgents),
    [filter, subAgents],
  );

  if (visible.length === 0) {
    // replay-page-refactor-v2: the dominant "No sub-agents yet" hero copy
    // is retired — the always-visible <SubAgentRosterStrip> is now the
    // status board for the team. Below the strip we keep a quiet, single-
    // line note for both the cold case and the filter-mismatch case so the
    // card-list area isn't mute. The rollup auto-recovery still clears a
    // stranded filter inside one --motion-standard beat.
    const copy =
      subAgents.length === 0
        ? 'No Task sub-agents have been dispatched yet.'
        : 'No sub-agents match this filter.';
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
      <div className="sub-agent-card-list" data-testid="sub-agent-card-list">
        {visible.map((sa) => (
          <SubAgentCard
            key={sa.id}
            subAgent={sa}
            now={now}
            titleSource={titleSourceById?.get(sa.id)}
            onOpenReplay={onOpenReplay}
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
    />
  );
}

interface VirtProps {
  visible: SubAgentDerived[];
  now: number;
  onOpenReplay?: (id: string) => void;
  titleSourceById?: Map<string, TitleSource>;
}

function SubAgentCardListVirtualized({
  visible,
  now,
  onOpenReplay,
  titleSourceById,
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
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
