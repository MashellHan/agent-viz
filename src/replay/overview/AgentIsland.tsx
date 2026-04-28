/**
 * AgentIsland — the rounded-rect morphing container for the Agent Overview.
 * Pass C: Cluster + Many + edges + overlay + nested pip + halo.
 */
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { KIND_META_HEX } from '../../components/KindIcon';
import type { OverviewModel, OverviewChild } from '../selectors/deriveOverviewModel';
import { IslandMainCard } from './IslandMainCard';
import { IslandSubCard } from './IslandSubCard';
import { IslandEdge } from './IslandEdge';
import { IslandEdgeBundle } from './IslandEdgeBundle';
import { IslandNestedPip } from './IslandNestedPip';
import { IslandAmbientHalo } from './IslandAmbientHalo';
import { IslandOverflowPill, IslandOverflowModal } from './IslandOverflow';
import { IslandExpandedOverlay, type OriginBox } from './IslandExpandedOverlay';
import { clusterGrid, pickTopByActivity } from './clusterLayout';
import { decideOverviewKey } from './OverviewKeyboard';
import { REDUCED_MOTION_TWEEN, SPRING_TOPOLOGY_SWAP } from './springs';

const EDGE_DOT_THRESHOLD = 8;
const MANY_VISIBLE_TOP = 8;

interface Props {
  model: OverviewModel;
  now: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface Anchor { x: number; y: number; }

function measureAnchor(
  containerRef: RefObject<HTMLElement | null>,
  el: Element | null,
  edge: 'top' | 'bottom',
): Anchor | null {
  if (!el || !containerRef.current) return null;
  const c = containerRef.current.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: r.left - c.left + r.width / 2,
    y: edge === 'top' ? r.top - c.top : r.bottom - c.top,
  };
}

export function AgentIsland({ model, now }: Props) {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const subRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const tint = model.mainAgent.currentTool
    ? hexToRgba(KIND_META_HEX[model.mainAgent.currentTool.kind] ?? '#0A84FF', 0.06)
    : hexToRgba('#0A84FF', 0.04);
  const transition = reduceMotion
    ? REDUCED_MOTION_TWEEN
    : { type: 'spring' as const, ...SPRING_TOPOLOGY_SWAP };
  const style: CSSProperties = { ['--island-tint' as string]: tint };

  const visibleChildren: OverviewChild[] = useMemo(() => {
    if (model.state !== 'many') return model.children;
    return pickTopByActivity(model.children, MANY_VISIBLE_TOP);
  }, [model.state, model.children]);

  const overflowChildren: OverviewChild[] = useMemo(() => {
    if (model.state !== 'many') return [];
    const set = new Set(visibleChildren.map((c) => c.id));
    return model.children.filter((c) => !set.has(c.id));
  }, [model.state, model.children, visibleChildren]);

  const [anchors, setAnchors] = useState<{ main: Anchor | null; children: Map<string, Anchor> }>(
    { main: null, children: new Map() },
  );
  const remeasure = useCallback(() => {
    const main = measureAnchor(containerRef, mainRef.current, 'bottom');
    const children = new Map<string, Anchor>();
    for (const child of visibleChildren) {
      const el = subRefs.current.get(child.id);
      const a = measureAnchor(containerRef, el ?? null, 'top');
      if (a) children.set(child.id, a);
    }
    setAnchors({ main, children });
  }, [visibleChildren]);
  useLayoutEffect(() => { remeasure(); }, [remeasure, model.state, model.children.length]);
  useEffect(() => {
    const onResize = () => remeasure();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [remeasure]);

  const activeEdgeCount = useMemo(
    () => visibleChildren.filter((c) => c.status === 'active').length,
    [visibleChildren],
  );
  const showTravelDot = !reduceMotion && activeEdgeCount <= EDGE_DOT_THRESHOLD;
  const haloActive = activeEdgeCount > 0 || model.mainAgent.currentTool !== undefined;
  const haloHex = model.mainAgent.currentTool
    ? KIND_META_HEX[model.mainAgent.currentTool.kind] ?? '#0A84FF'
    : '#0A84FF';

  const [expanded, setExpanded] = useState<{ child: OverviewChild; box: OriginBox } | null>(null);
  const [overflowOpen, setOverflowOpen] = useState(false);

  const handleSubClick = useCallback((child: OverviewChild) => {
    const el = subRefs.current.get(child.id);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setExpanded({ child, box: { x: r.left, y: r.top, width: r.width, height: r.height } });
  }, []);
  const closeExpanded = useCallback(() => setExpanded(null), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const action = decideOverviewKey(e.key, {
        overlayOpen: !!expanded,
        modalOpen: overflowOpen,
        cardFocused: false,
      });
      if (action.type === 'close-overlay') { e.preventDefault(); closeExpanded(); }
      else if (action.type === 'close-modal') { e.preventDefault(); setOverflowOpen(false); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [expanded, overflowOpen, closeExpanded]);

  const isCluster = model.state === 'cluster';
  const isMany = model.state === 'many';
  const isConstellation = model.state === 'constellation';
  const grid = isCluster ? clusterGrid(visibleChildren.length) : null;

  const setSubRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      if (el) subRefs.current.set(id, el);
      else subRefs.current.delete(id);
    },
    [],
  );

  return (
    <LayoutGroup id="agent-island">
      <IslandAmbientHalo colorHex={haloHex} active={haloActive} />
      <motion.section
        ref={containerRef}
        layout
        transition={transition}
        className={`agent-island agent-island-${model.state}`}
        data-testid="agent-island"
        data-state={model.state}
        data-active-edges={activeEdgeCount}
        data-expanded={expanded ? 'true' : 'false'}
        role="region"
        aria-label="Agent topology"
        aria-live="polite"
        style={style}
      >
        <div ref={mainRef} className="agent-island__main-row">
          <IslandMainCard main={model.mainAgent} now={now} />
        </div>
        {(isConstellation || isCluster) && anchors.main && anchors.children.size > 0 && (
          <svg
            className="agent-island__edges"
            data-testid="agent-island-edges"
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}
          >
            {isConstellation &&
              visibleChildren.map((child) => {
                const a = anchors.children.get(child.id);
                if (!a) return null;
                return (
                  <IslandEdge
                    key={`main->${child.id}`}
                    edgeId={`main->${child.id}`}
                    fromX={anchors.main!.x}
                    fromY={anchors.main!.y}
                    toX={a.x}
                    toY={a.y}
                    state={child.status}
                    showTravelDot={showTravelDot}
                  />
                );
              })}
            {isCluster && (
              <IslandEdgeBundle
                fromX={anchors.main.x}
                fromY={anchors.main.y}
                showTravelDot={showTravelDot}
                children={visibleChildren
                  .map((child) => {
                    const a = anchors.children.get(child.id);
                    if (!a) return null;
                    return { edgeId: `main->${child.id}`, toX: a.x, toY: a.y, state: child.status };
                  })
                  .filter((x): x is NonNullable<typeof x> => x !== null)}
              />
            )}
          </svg>
        )}
        {model.children.length > 0 && (
          <div
            className={`agent-island__children agent-island__children-${model.state}`}
            data-testid="agent-island-children"
            data-count={visibleChildren.length}
            data-overflow-count={overflowChildren.length}
            style={
              isCluster && grid
                ? {
                    display: 'grid',
                    gridTemplateColumns: `repeat(${grid.cols}, 220px)`,
                    gap: '12px',
                    justifyContent: 'center',
                  }
                : undefined
            }
          >
            <AnimatePresence initial={false}>
              {visibleChildren.map((child) => (
                <div
                  key={child.id}
                  ref={setSubRef(child.id)}
                  style={{ position: 'relative' }}
                  onClick={() => handleSubClick(child)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSubClick(child);
                    }
                  }}
                  data-testid="island-sub-card-wrapper"
                >
                  <IslandSubCard child={child} now={now} compact={isCluster || isMany} />
                  {child.nestedCount > 0 && (
                    <div className="island-nested-pip-anchor">
                      <IslandNestedPip count={child.nestedCount} onClick={() => handleSubClick(child)} />
                    </div>
                  )}
                </div>
              ))}
            </AnimatePresence>
          </div>
        )}
        {isMany && overflowChildren.length > 0 && (
          <div className="agent-island__overflow-row">
            <IslandOverflowPill count={overflowChildren.length} onClick={() => setOverflowOpen(true)} />
          </div>
        )}
      </motion.section>

      <AnimatePresence>
        {expanded && (
          <IslandExpandedOverlay
            key={expanded.child.id}
            child={expanded.child}
            originBox={expanded.box}
            onClose={closeExpanded}
          />
        )}
      </AnimatePresence>

      <IslandOverflowModal
        open={overflowOpen}
        items={overflowChildren}
        onClose={() => setOverflowOpen(false)}
      />
    </LayoutGroup>
  );
}
