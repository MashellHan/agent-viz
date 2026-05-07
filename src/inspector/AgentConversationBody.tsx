/**
 * AgentConversationBody — terminal-style conversation history for a single
 * agent (main or sub). Renders inside the Inspector when
 * `selection.kind === 'agent'`.
 *
 * Selection contract:
 *   - `agentId === 'main'`           → main agent (parent session, !isSidechain)
 *   - `agentId === <dispatchSpanId>` → sub-agent (child session spans)
 *
 * replay-content-density §B3 changes:
 *   - Lazy-fetches the child session via `getSessionSpans(childSessionId)`
 *     when the dispatch references a child not present in the parent's
 *     frame cache. Keyed cache by (parentSessionId, agentId) for the
 *     lifetime of the selection — second click on the same agent is
 *     instant (Q-DEV-1: kept local to the body, not hoisted into the
 *     store, to keep store responsibilities narrow).
 *   - Three honest empty-states replace the single misleading
 *     "No turns yet — waiting for first message." copy:
 *       1. Loading transcript… (skeleton rows; while child-session fetch
 *          in flight)
 *       2. No child session was ever recorded (dispatch row preview at
 *          70% opacity)
 *       3. Child session loaded, zero non-meta spans
 *     Each variant carries a status badge mirroring the sub-agent card
 *     so the user knows in <1s why the body is empty.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Span } from '../types/agent';
import { deriveState } from '../types/agent';
import { getSessionSpans, onSessionUpdated } from '../ipc/sessions';
import { metaLine } from '../replay/flow/FlowNodeDom';
import { formatRowPreview } from './selectors/formatRowPreview';
import { useReplayStore } from '../replay/store';
import { deriveSubAgentStatus, type SubAgentStatus } from '../replay/selectors/deriveSubAgentStatus';

const PINNED_THRESHOLD_PX = 32;

const STATUS_LABEL: Record<SubAgentStatus | 'active', string> = {
  active: 'ACTIVE',
  done: 'DONE',
  failed: 'FAILED',
  stuck: 'STUCK',
  idle: 'IDLE',
};

interface Props {
  sessionId: string;
  agentId: string;
  /** When true, omit the in-component header (Inspector renders its own). */
  chromeless?: boolean;
  /** Workspace cwd for the session (file paths are rendered workspace-
   *  relative when this is set). Threaded through per Q-DEV-CWD-PROP so
   *  the formatter stays pure. Optional — formatter degrades to absolute
   *  paths when undefined. */
  sessionCwd?: string;
}

export function AgentConversationBody({ sessionId, agentId, chromeless, sessionCwd }: Props) {
  const [spans, setSpans] = useState<Span[]>([]);
  // replay-content-density B3.2: lazy-fetched child session spans, keyed by
  // childSessionId. Persists for the component's lifetime (re-mount on
  // selection change clears it via useState) so a re-render doesn't re-fetch.
  const [childSpans, setChildSpans] = useState<Span[]>([]);
  const [childFetchState, setChildFetchState] = useState<
    'idle' | 'loading' | 'loaded'
  >('idle');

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

  // Find the dispatch span (sub-agent only) and its referenced child session.
  const dispatch = useMemo<Span | null>(() => {
    if (isMain) return null;
    return spans.find((s) => s.id === agentId) ?? null;
  }, [spans, agentId, isMain]);

  const childSessionId =
    dispatch && dispatch.action.kind === 'subagent_dispatch'
      ? dispatch.action.childSessionId
      : undefined;

  // Lazy-fetch the child session if needed. Triggered when (a) dispatch
  // exists, (b) childSessionId is set, (c) no spans with that sessionId
  // are already in the parent's frame cache.
  useEffect(() => {
    if (isMain) return;
    if (!childSessionId) {
      setChildFetchState('idle');
      setChildSpans([]);
      return;
    }
    const inCache = spans.some((s) => s.sessionId === childSessionId);
    if (inCache) {
      // Parent's frame cache already has them — no IPC fetch needed.
      setChildFetchState('loaded');
      return;
    }
    let cancelled = false;
    setChildFetchState('loading');
    getSessionSpans(childSessionId)
      .then((s) => {
        if (cancelled) return;
        setChildSpans(s);
        setChildFetchState('loaded');
      })
      .catch(() => {
        if (!cancelled) setChildFetchState('loaded');
      });
    // Subscribe to live updates for the child session too so an in-flight
    // sub-agent's transcript continues to grow while the user watches.
    let unlisten: (() => void) | null = null;
    onSessionUpdated((sid) => {
      if (sid !== childSessionId) return;
      getSessionSpans(childSessionId)
        .then((s) => {
          if (!cancelled) setChildSpans(s);
        })
        .catch(() => {});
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
  }, [isMain, childSessionId, spans]);

  // Resolve the agent's spans for rendering.
  const { label, kindLabel, agentSpans } = useMemo(() => {
    if (isMain) {
      const own = spans
        .filter((s) => !s.isSidechain)
        .slice()
        .sort((a, b) => a.timestamp - b.timestamp);
      return { label: 'Main session', kindLabel: 'MAIN AGENT' as const, agentSpans: own };
    }
    let agentType = '';
    if (dispatch && dispatch.action.kind === 'subagent_dispatch') {
      agentType = dispatch.action.agentType ?? '';
    }
    // Prefer the parent frame-cache child-spans (when present), then
    // overlay lazy-fetched childSpans (for sub-agents whose child JSONL
    // wasn't co-loaded).
    const inCacheChild = childSessionId
      ? spans.filter((s) => s.sessionId === childSessionId)
      : [];
    const merged = inCacheChild.length > 0 ? inCacheChild : childSpans;
    const own = (dispatch ? [dispatch, ...merged] : merged)
      .slice()
      .sort((a, b) => a.timestamp - b.timestamp);
    return {
      label: agentType ? `subagent · ${agentType}` : 'subagent',
      kindLabel: 'SUB AGENT' as const,
      agentSpans: own,
    };
  }, [spans, childSpans, childSessionId, agentId, isMain, dispatch]);

  // Derive sub-agent status (for the empty-state badge mirror).
  const sessionMeta = useReplayStore((s) =>
    s.sessions.get(sessionId) ? null : null,
  );
  void sessionMeta;
  const subAgentStatus: SubAgentStatus | null = useMemo(() => {
    if (isMain) return null;
    if (!dispatch) return null;
    // Determine parent liveness — pull session metadata via the store's
    // selectedSessionId path. Since the store keyed sessions are frame
    // caches, not Session metadata, we approximate parentLive by checking
    // whether there's any span newer than 5 minutes ago. (The same
    // heuristic underpins replay-page-refactor-v2's STUCK rule.)
    const now = Date.now();
    const newest = spans.reduce((m, s) => Math.max(m, s.timestamp), 0);
    const parentLive = now - newest < 5 * 60_000;
    const merged = childSessionId
      ? [...spans.filter((s) => s.sessionId === childSessionId), ...childSpans]
      : [];
    const own = [dispatch, ...merged];
    return deriveSubAgentStatus(own, parentLive, now);
  }, [isMain, dispatch, spans, childSpans, childSessionId]);

  // Pinned-only auto-scroll state machine.
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(true);
  const [pillCount, setPillCount] = useState(0);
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

  // Resolve the empty-state variant. Per spec §B3.3 / design §3.a-c:
  //   - 'loading'        : sub-agent + dispatch known + childFetchState=loading
  //   - 'no-child'       : sub-agent + dispatch present + childSessionId is undefined
  //   - 'zero-turns'     : sub-agent + child loaded with zero non-meta spans
  //   - 'main-empty'     : main agent + zero spans (preserve old behavior)
  //   - null (no banner) : we have content
  type EmptyVariant = 'loading' | 'no-child' | 'zero-turns' | 'main-empty';
  const emptyVariant: EmptyVariant | null = useMemo(() => {
    if (agentSpans.length > 1) return null;
    if (isMain) {
      return agentSpans.length === 0 ? 'main-empty' : null;
    }
    if (!dispatch) return null;
    if (childFetchState === 'loading') return 'loading';
    if (!childSessionId) return 'no-child';
    // childSessionId set + fetch resolved (or in cache) but no extra spans
    // beyond the dispatch row → zero non-meta turns recorded.
    if (agentSpans.length <= 1) return 'zero-turns';
    return null;
  }, [agentSpans.length, isMain, dispatch, childFetchState, childSessionId]);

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
        {emptyVariant ? (
          <EmptyState
            variant={emptyVariant}
            status={subAgentStatus}
            dispatch={dispatch}
            sessionCwd={sessionCwd}
          />
        ) : (
          agentSpans.map((s) => <ConvoRow key={s.id} span={s} sessionCwd={sessionCwd} />)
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

void deriveState; // imported to keep symbol available for future use

interface EmptyStateProps {
  variant: 'loading' | 'no-child' | 'zero-turns' | 'main-empty';
  status: SubAgentStatus | null;
  dispatch: Span | null;
  sessionCwd?: string;
}

function EmptyState({ variant, status, dispatch, sessionCwd }: EmptyStateProps) {
  const badge = status ? (
    <span
      className={`agent-convo-empty-badge badge badge-${status}`}
      data-testid="agent-convo-empty-badge"
      data-status={status}
    >
      <span className="t-micro badge-label">{STATUS_LABEL[status]}</span>
    </span>
  ) : null;

  if (variant === 'main-empty') {
    return (
      <div
        className="agent-convo-empty t-meta"
        data-testid="agent-convo-empty"
        data-variant="main-empty"
      >
        No turns yet — waiting for first message.
      </div>
    );
  }

  if (variant === 'loading') {
    return (
      <div
        className="agent-convo-empty agent-convo-empty-loading"
        data-testid="agent-convo-empty"
        data-variant="loading"
      >
        <div className="agent-convo-skeleton" aria-hidden>
          <div className="agent-convo-skeleton-row" style={{ width: '60%' }} />
          <div className="agent-convo-skeleton-row" style={{ width: '80%' }} />
          <div className="agent-convo-skeleton-row" style={{ width: '40%' }} />
        </div>
        <p className="agent-convo-empty-copy t-meta">
          Loading transcript… {badge}
        </p>
        <p className="agent-convo-empty-secondary t-meta t-tertiary">
          Fetching child session log from disk.
        </p>
      </div>
    );
  }

  if (variant === 'no-child') {
    return (
      <div
        className="agent-convo-empty agent-convo-empty-no-child"
        data-testid="agent-convo-empty"
        data-variant="no-child"
      >
        <p className="agent-convo-empty-copy t-body">
          This sub-agent finished without a separate conversation log. Only
          the dispatch turn was recorded. {badge}
        </p>
        <p className="agent-convo-empty-secondary t-meta t-tertiary">
          Showing dispatch turn below.
        </p>
        {dispatch && (
          <div
            className="agent-convo-dispatch-preview"
            data-testid="agent-convo-dispatch-preview"
            style={{ opacity: 0.7 }}
          >
            <ConvoRow span={dispatch} sessionCwd={sessionCwd} />
          </div>
        )}
      </div>
    );
  }

  // zero-turns
  return (
    <div
      className="agent-convo-empty agent-convo-empty-zero-turns"
      data-testid="agent-convo-empty"
      data-variant="zero-turns"
    >
      <p className="agent-convo-empty-copy t-body">
        This sub-agent has no recorded turns yet. {badge}
      </p>
      <p className="agent-convo-empty-secondary t-meta t-tertiary">
        Either it never spoke, or the log file is empty.
      </p>
    </div>
  );
}

function ConvoRow({ span, sessionCwd }: { span: Span; sessionCwd?: string }) {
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
  // inspector-row-detail: per-kind formatter (line 2) + optional metaLine
  // (line 3). Title attribute carries the un-clipped full preview.
  const preview = formatRowPreview(span, sessionCwd);
  const meta = metaLine(span);
  const isMono = preview.kind !== 'prose';
  return (
    <div className="convo-row convo-row-tool">
      <div className="convo-row-meta">
        <span className="convo-kind">{a.kind}</span>
        <span className="convo-ts">{ts}</span>
        {span.durationMs != null && <span className="convo-dur">· {span.durationMs}ms</span>}
      </div>
      <div
        className="convo-row-summary"
        data-mono={isMono ? 'true' : 'false'}
        data-tool-kind={preview.kind}
        title={preview.fullText}
      >
        {preview.kind === 'kv' && preview.keyPrefix ? (
          <>
            <span className="convo-row-summary-key">{preview.keyPrefix}</span>
            {preview.text}
          </>
        ) : (
          preview.text
        )}
      </div>
      {meta && (
        <div className="convo-row-meta-line" data-testid="convo-row-meta-line">
          {meta}
        </div>
      )}
    </div>
  );
}
