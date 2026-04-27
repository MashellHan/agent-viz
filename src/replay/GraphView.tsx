/**
 * GraphView — React Flow canvas. Builds nodes/edges via dagreLayout (two-pass),
 * with a custom KindNode renderer per AgentAction kind. Subagent groups become
 * RF parent nodes; their children carry parentNode + extent='parent'.
 */
import { memo, useEffect, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Edge,
  type Node,
  type NodeProps,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { layoutGraph } from './dagreLayout';
import { useActiveFrames, useReplayStore } from './store';
import { KIND_META, KindIcon } from '../components/KindIcon';
import type { Span } from '../types/agent';

interface KindNodeData {
  span: Span;
  isPlayhead: boolean;
  isFuture: boolean;
  isSelected: boolean;
}

const KindNode = memo(function KindNode({ data }: NodeProps<KindNodeData>) {
  const { span, isPlayhead, isFuture, isSelected } = data;
  const meta = KIND_META[span.action.kind];
  return (
    <div
      className="graph-node"
      data-testid="graph-node"
      data-kind={span.action.kind}
      data-playhead={isPlayhead}
      data-future={isFuture}
      data-selected={isSelected}
      style={{ borderColor: isSelected ? 'var(--focus-ring)' : undefined }}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <div className="graph-node-header" style={{ color: meta.color }}>
        <KindIcon kind={span.action.kind} size={14} />
        <span>{meta.label}</span>
      </div>
      <div className="graph-node-summary">{summarize(span)}</div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  );
});

const GroupNode = memo(function GroupNode({ data }: NodeProps<{ label: string }>) {
  return (
    <div className="graph-group" data-label={data.label} style={{ width: '100%', height: '100%' }} />
  );
});

const NODE_TYPES = { kind: KindNode, group: GroupNode };

function summarize(span: Span): string {
  const a = span.action;
  switch (a.kind) {
    case 'user_message':
    case 'assistant_text':
      return (a.text ?? '').slice(0, 60);
    case 'assistant_thinking':
      return `${a.text.length} chars`;
    case 'file_read':
    case 'file_edit':
    case 'file_write':
      return a.filePath;
    case 'bash':
      return a.command.slice(0, 60);
    case 'grep':
      return a.pattern;
    case 'glob':
      return a.pattern;
    case 'todo_update':
      return `${a.todos.length} todos`;
    case 'web_fetch':
      return a.url;
    case 'web_search':
      return a.query;
    case 'mcp_tool_call':
      return `${a.server} · ${a.tool}`;
    case 'skill_invoke':
      return a.skillName;
    case 'subagent_dispatch':
      return a.agentType;
    case 'subagent_return':
      return a.ok ? 'ok' : 'failed';
    case 'hook_fired':
      return a.hookEvent;
    case 'tool_other':
      return a.toolName;
    case 'unknown':
      return a.rawType;
  }
}

function GraphInner() {
  const frames = useActiveFrames();
  const currentFrame = useReplayStore((s) => s.currentFrame);
  const selectedSpanId = useReplayStore((s) => s.selectedSpanId);
  const setSelected = useReplayStore((s) => s.setSelected);
  const rf = useReactFlow();

  const layout = useMemo(() => layoutGraph(frames), [frames]);

  // Map LayoutNode → RF Node, RF Edge.
  const { nodes, edges } = useMemo(() => {
    const ns: Node[] = [];
    for (const ln of layout.nodes) {
      if (ln.isGroup) {
        ns.push({
          id: ln.id,
          type: 'group',
          position: { x: ln.x, y: ln.y },
          data: { label: 'subagent · ' + (ln.span.action.kind === 'subagent_dispatch' ? ln.span.action.agentType : '') },
          style: { width: ln.width, height: ln.height, background: 'transparent' },
          draggable: false,
          selectable: false,
        });
      }
    }
    for (const ln of layout.nodes) {
      if (ln.isGroup) continue;
      const idx = frames.findIndex((f) => f.id === ln.id);
      const isPlayhead = idx === currentFrame;
      const isFuture = idx > currentFrame;
      const isSelected = ln.id === selectedSpanId;
      const baseNode: Node<KindNodeData> = {
        id: ln.id,
        type: 'kind',
        position: ln.parentGroupId
          ? { x: ln.relX ?? 0, y: ln.relY ?? 0 }
          : { x: ln.x, y: ln.y },
        data: { span: ln.span, isPlayhead, isFuture, isSelected },
        draggable: false,
        ...(ln.parentGroupId
          ? { parentNode: ln.parentGroupId, extent: 'parent' as const }
          : {}),
      };
      ns.push(baseNode);
    }
    const es: Edge[] = layout.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: 'smoothstep',
      animated: false,
      style: {
        stroke: e.type === 'fork' || e.type === 'join' ? 'var(--orange)' : 'var(--text-tertiary)',
        strokeWidth: e.type === 'fork' || e.type === 'join' ? 1.5 : 1,
        strokeDasharray: e.type === 'fork' || e.type === 'join' ? '4 4' : undefined,
      },
    }));
    return { nodes: ns, edges: es };
  }, [layout, frames, currentFrame, selectedSpanId]);

  // Pan to keep playhead node in view when it changes.
  const lastFrameRef = useRef(currentFrame);
  useEffect(() => {
    if (lastFrameRef.current === currentFrame) return;
    lastFrameRef.current = currentFrame;
    const sp = frames[currentFrame];
    if (!sp) return;
    const ln = layout.nodes.find((n) => n.id === sp.id);
    if (!ln) return;
    // Center the playhead node smoothly.
    rf.setCenter(ln.x + ln.width / 2, ln.y + ln.height / 2, {
      zoom: rf.getZoom(),
      duration: 240,
    });
  }, [currentFrame, frames, layout, rf]);

  // Initial paint: for the dagre two-pass layout (small/medium graphs),
  // fitView so the user sees the whole DAG. For the vertical-strip
  // fallback (3000+ span sessions), fitView would zoom to ~0.003 and
  // make every node a sub-pixel speck — instead, center on the playhead
  // at zoom 1 so the user can see actual content immediately.
  useEffect(() => {
    if (frames.length === 0) return;
    const sp = frames[currentFrame];
    const ln = layout.nodes.find((n) => n.id === sp?.id);
    const center = () => {
      if (layout.singlePass && ln) {
        rf.setCenter(ln.x + ln.width / 2, ln.y + ln.height / 2, { zoom: 1, duration: 0 });
      } else if (ln) {
        rf.fitView({ padding: 0.2, duration: 0, maxZoom: 1.25, minZoom: 0.1 });
      }
    };
    const t1 = setTimeout(center, 0);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(center);
    });
    return () => {
      clearTimeout(t1);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frames.length === 0, layout.nodes.length, layout.singlePass]);

  return (
    <div className="graph-canvas" data-testid="graph-view" data-single-pass={layout.singlePass}>
      <ReactFlow
        nodes={nodes as Node[]}
        edges={edges}
        nodeTypes={NODE_TYPES as any}
        onNodeClick={(_, n) => {
          if (n.type === 'kind') setSelected(n.id);
        }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        defaultEdgeOptions={{ type: 'smoothstep' }}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.05}
        maxZoom={2}
      >
        <Background gap={24} size={1} color="var(--border-hairline)" />
        <Controls showInteractive={false} className="rf-controls-dark" />
        <MiniMap
          pannable
          zoomable
          className="rf-minimap-dark"
          maskColor="rgba(14, 15, 17, 0.92)"
          style={{ backgroundColor: '#161719' }}
          nodeColor={(n) => {
            const data = n.data as KindNodeData | undefined;
            if (!data?.span) return 'var(--gray-3)';
            return KIND_META[data.span.action.kind].color || 'var(--gray-3)';
          }}
          nodeStrokeColor="var(--border-strong)"
        />
      </ReactFlow>
    </div>
  );
}

export function GraphView() {
  return (
    <ReactFlowProvider>
      <GraphInner />
    </ReactFlowProvider>
  );
}
