/**
 * AgentConversationBody — terminal-style conversation history for a single
 * agent (main or sub). Renders inside the Inspector when
 * `selection.kind === 'agent'`.
 *
 * Selection contract:
 *   - `agentId === 'main'`           → main agent (parent session, !isSidechain)
 *   - `agentId === <dispatchSpanId>` → sub-agent (child session spans)
 *
 * Behavior (inspector-agent-conversation):
 *   - Pinned-only auto-scroll: if the user is within 32 px of the bottom, new
 *     turns scroll the container to the bottom (instant — `scrollTop =
 *     scrollHeight`, `scroll-behavior: auto`). If the user has scrolled up,
 *     new turns instead increment a counter and surface a `↓ N new` pill;
 *     clicking the pill jumps to bottom and resets the counter.
 *   - Optional `chromeless` prop suppresses the in-component header so the
 *     Inspector can render its own `<InspectorAgentHeader>` (the only consumer
 *     today). Default `false` preserves backward compatibility.
 *   - Scroll container is focusable (`tabIndex=0`, `aria-label="Conversation
 *     transcript"`) so PgUp/PgDn work immediately. On agent change, focus
 *     moves to the container.
 *   - Empty-state copy: "No turns yet — waiting for first message."
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Span } from '../types/agent';
import { getSessionSpans, onSessionUpdated } from '../ipc/sessions';
import { summarizeSpan } from '../replay/flow/FlowNodeDom';

const PINNED_THRESHOLD_PX = 32;

interface Props {
  sessionId: string;
  agentId: string;
  /** When true, omit the in-component header (Inspector renders its own). */
  chromeless?: boolean;
}

export function AgentConversationBody({ sessionId, agentId, chromeless }: Props) {
  const [spans, setSpans] = useState<Span[]>([]);
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | null = null;
    const fetch = () =>
      getSessionSpans(sessionId)
        .then((s) => {
          if (!cancelled) setSpans(s);
        })
        .catch(() => {});
    fetch();
    onSessionUpdated((sid) => {
      if (sid === sessionId) fetch();
    })
      .then((u) => {
        if (cancelled) u();
        else unlisten = u;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (unlisten) unlisten();
    };
  }, [sessionId]);

  const isMain = agentId === 'main';
  const { label, kindLabel, agentSpans } = useMemo(() => {
    if (isMain) {
      const own = spans
        .filter((s) => !s.isSidechain)
        .slice()
        .sort((a, b) => a.timestamp - b.timestamp);
      return { label: 'Main session', kindLabel: 'MAIN AGENT' as const, agentSpans: own };
    }
    const dispatch = spans.find((s) => s.id === agentId);
    let agentType = '';
    let childId: string | undefined;
    if (dispatch && dispatch.action.kind === 'subagent_dispatch') {
      agentType = dispatch.action.agentType ?? '';
      childId = dispatch.action.childSessionId;
    }
    const child = childId ? spans.filter((s) => s.sessionId === childId) : [];
    const own = (dispatch ? [dispatch, ...child] : child)
      .slice()
      .sort((a, b) => a.timestamp - b.timestamp);
    return {
      label: agentType ? `subagent · ${agentType}` : 'subagent',
      kindLabel: 'SUB AGENT' as const,
      agentSpans: own,
    };
  }, [spans, agentId, isMain]);

  // Pinned-only auto-scroll state machine.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(true);
  const [pillCount, setPillCount] = useState(0);
  // Track the last span count we observed pinned at, so when a new turn
  // arrives we can decide between scrolling-to-bottom vs. incrementing pill.
  const prevLenRef = useRef(0);

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  // On agent change, reset pinned state, scroll to bottom, and move focus
  // so PgUp/PgDn / Arrow scroll work immediately.
  useEffect(() => {
    setPinned(true);
    setPillCount(0);
    prevLenRef.current = 0;
    // Defer focus + scroll a tick so the DOM has the new rows.
    queueMicrotask(() => {
      scrollToBottom();
      scrollRef.current?.focus({ preventScroll: true });
    });
  }, [sessionId, agentId]);

  // On span-count change: if pinned, jump to bottom; else add to pill.
  useEffect(() => {
    const len = agentSpans.length;
    const delta = len - prevLenRef.current;
    prevLenRef.current = len;
    if (delta <= 0) return;
    if (pinned) {
      // Jump instantly.
      scrollToBottom();
      setPillCount(0);
    } else {
      setPillCount((c) => c + delta);
    }
  }, [agentSpans.length, pinned]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nowPinned = distance <= PINNED_THRESHOLD_PX;
    setPinned((prev) => {
      if (prev === nowPinned) return prev;
      if (nowPinned) {
        // Re-pinned: clear pill.
        setPillCount(0);
      }
      return nowPinned;
    });
  };

  const onPillClick = () => {
    scrollToBottom();
    setPinned(true);
    setPillCount(0);
  };

  return (
    <div className="agent-convo" data-testid="agent-conversation">
      {!chromeless && (
        <div className="agent-convo-header" data-agent-kind={isMain ? 'main' : 'sub'}>
          <span
            className={`agent-convo-badge agent-convo-badge-${isMain ? 'main' : 'sub'}`}
            data-testid="agent-convo-badge"
          >
            {kindLabel}
          </span>
          <span className="agent-convo-label" title={label}>
            {label}
          </span>
          <span className="agent-convo-count t-meta">{agentSpans.length} spans</span>
        </div>
      )}
      <div
        className="agent-convo-scroll"
        ref={scrollRef}
        data-testid="agent-convo-scroll"
        tabIndex={0}
        aria-label="Conversation transcript"
        aria-live="polite"
        style={{ scrollBehavior: 'auto', position: 'relative' }}
        onScroll={onScroll}
      >
        {agentSpans.length === 0 ? (
          <div className="agent-convo-empty t-meta">
            No turns yet — waiting for first message.
          </div>
        ) : (
          agentSpans.map((s) => <ConvoRow key={s.id} span={s} />)
        )}
        <button
          type="button"
          className="agent-convo-jump-pill"
          data-testid="agent-convo-jump-pill"
          data-visible={pillCount > 0 ? 'true' : 'false'}
          data-count={pillCount}
          aria-label={`Jump to latest, ${pillCount} new turns`}
          onClick={onPillClick}
          tabIndex={pillCount > 0 ? 0 : -1}
        >
          ↓ {pillCount > 99 ? '99+' : pillCount} new
        </button>
      </div>
    </div>
  );
}

function ConvoRow({ span }: { span: Span }) {
  const a = span.action;
  const ts = new Date(span.timestamp).toLocaleTimeString();
  if (
    a.kind === 'user_message' ||
    a.kind === 'assistant_text' ||
    a.kind === 'assistant_thinking'
  ) {
    const role =
      a.kind === 'user_message'
        ? 'USER'
        : a.kind === 'assistant_thinking'
          ? 'THINKING'
          : 'ASSISTANT';
    return (
      <div className={`convo-row convo-row-${a.kind}`} data-role={role}>
        <div className="convo-row-meta">
          <span className="convo-role">{role}</span>
          <span className="convo-ts">{ts}</span>
        </div>
        <pre className="convo-row-text">{a.text ?? ''}</pre>
      </div>
    );
  }
  return (
    <div className="convo-row convo-row-tool">
      <div className="convo-row-meta">
        <span className="convo-kind">{a.kind}</span>
        <span className="convo-ts">{ts}</span>
        {span.durationMs != null && <span className="convo-dur">· {span.durationMs}ms</span>}
      </div>
      <div className="convo-row-summary">{summarizeSpan(span)}</div>
    </div>
  );
}
