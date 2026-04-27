import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useReplayStore } from '../src/replay/store';
import type { Span } from '../src/types/agent';

function reset() {
  useReplayStore.setState({
    activeSessionId: null,
    sessions: new Map(),
    currentFrame: 0,
    isPlaying: false,
    speed: 1,
    view: 'timeline',
    density: 'default',
    selectedSpanId: null,
    drawerOpen: false,
    searchOpen: false,
    searchQuery: '',
    searchCaseSensitive: false,
    searchRegex: false,
    searchResults: [],
    searchActiveIndex: 0,
    bookmarks: new Map(),
    breadcrumb: [],
    autoFollow: true,
    diffViewerLoaded: false,
  });
}

let i = 0;
function mkSpan(ts: number): Span {
  i += 1;
  return {
    id: `s${i}-${ts}`,
    sessionId: 'sess',
    timestamp: ts,
    isSidechain: false,
    action: { kind: 'user_message', text: String(ts), isMeta: false },
    raw: {},
  };
}

describe('useReplayStore', () => {
  beforeEach(() => {
    reset();
    if (typeof localStorage !== 'undefined') localStorage.clear();
  });
  afterEach(() => reset());

  it('enterReplay sorts frames and seeds the breadcrumb', () => {
    const frames = [mkSpan(300), mkSpan(100), mkSpan(200)];
    useReplayStore.getState().enterReplay('sess', 'parent', frames);
    const st = useReplayStore.getState();
    expect(st.activeSessionId).toBe('sess');
    expect(st.sessions.get('sess')!.frames.map((s) => s.timestamp)).toEqual([100, 200, 300]);
    expect(st.breadcrumb).toEqual([{ sessionId: 'sess', label: 'parent' }]);
    expect(st.currentFrame).toBe(0);
  });

  it('stepFrame clamps to bounds', () => {
    const frames = [mkSpan(1), mkSpan(2), mkSpan(3)];
    useReplayStore.getState().enterReplay('sess', 'p', frames);
    useReplayStore.getState().stepFrame(1);
    expect(useReplayStore.getState().currentFrame).toBe(1);
    useReplayStore.getState().stepFrame(99);
    expect(useReplayStore.getState().currentFrame).toBe(2);
    useReplayStore.getState().stepFrame(-50);
    expect(useReplayStore.getState().currentFrame).toBe(0);
  });

  it('addBookmark persists to localStorage and dedupes by frame', () => {
    const frames = [mkSpan(1), mkSpan(2)];
    useReplayStore.getState().enterReplay('sess', 'p', frames);
    useReplayStore.getState().addBookmark(1, 'mark a');
    useReplayStore.getState().addBookmark(1, 'mark a again'); // dedup
    const bms = useReplayStore.getState().bookmarks.get('sess')!;
    expect(bms).toHaveLength(1);
    expect(bms[0].label).toBe('mark a');
    const raw = localStorage.getItem('agent-viz.bookmarks.sess');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!)).toHaveLength(1);
  });

  it('appendFrames merges by id and auto-follows when autoFollow is on', () => {
    const a = mkSpan(1);
    const b = mkSpan(2);
    useReplayStore.getState().enterReplay('sess', 'p', [a, b]);
    useReplayStore.getState().setCurrentFrame(0);
    const c = mkSpan(3);
    useReplayStore.getState().appendFrames('sess', [c, b]); // b is dup
    const st = useReplayStore.getState();
    expect(st.sessions.get('sess')!.frames).toHaveLength(3);
    expect(st.currentFrame).toBe(2); // auto-follow
  });

  it('appendFrames does NOT advance playhead when autoFollow=false', () => {
    const a = mkSpan(1);
    useReplayStore.getState().enterReplay('sess', 'p', [a]);
    useReplayStore.getState().setAutoFollow(false);
    useReplayStore.getState().setCurrentFrame(0);
    useReplayStore.getState().appendFrames('sess', [mkSpan(2), mkSpan(3)]);
    expect(useReplayStore.getState().currentFrame).toBe(0);
  });

  it('search results cycle via cycleSearch', () => {
    const frames = [mkSpan(1), mkSpan(2), mkSpan(3), mkSpan(4)];
    useReplayStore.getState().enterReplay('sess', 'p', frames);
    useReplayStore.getState().setSearchResults([1, 3]);
    expect(useReplayStore.getState().currentFrame).toBe(0); // unchanged
    useReplayStore.getState().cycleSearch(1);
    expect(useReplayStore.getState().currentFrame).toBe(3);
    useReplayStore.getState().cycleSearch(1);
    expect(useReplayStore.getState().currentFrame).toBe(1); // wrap
    useReplayStore.getState().cycleSearch(-1);
    expect(useReplayStore.getState().currentFrame).toBe(3);
  });

  it('markDiffViewerLoaded sets the flag exactly once', () => {
    expect(useReplayStore.getState().diffViewerLoaded).toBe(false);
    useReplayStore.getState().markDiffViewerLoaded();
    expect(useReplayStore.getState().diffViewerLoaded).toBe(true);
    useReplayStore.getState().markDiffViewerLoaded();
    expect(useReplayStore.getState().diffViewerLoaded).toBe(true);
  });
});
