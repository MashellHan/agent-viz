/**
 * SearchBar — overlay search box. Live-filters frames against the prebuilt
 * search index; ↑/↓ cycle through hits; Enter snaps the playhead.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useActiveFrames, useReplayStore } from './store';
import { buildSearchIndex, searchFrames } from './searchIndex';

export function SearchBar() {
  const open = useReplayStore((s) => s.searchOpen);
  const close = useReplayStore((s) => s.closeSearch);
  const query = useReplayStore((s) => s.searchQuery);
  const setQuery = useReplayStore((s) => s.setSearchQuery);
  const cs = useReplayStore((s) => s.searchCaseSensitive);
  const re = useReplayStore((s) => s.searchRegex);
  const setCs = useReplayStore((s) => s.setSearchCaseSensitive);
  const setRe = useReplayStore((s) => s.setSearchRegex);
  const setResults = useReplayStore((s) => s.setSearchResults);
  const results = useReplayStore((s) => s.searchResults);
  const activeIdx = useReplayStore((s) => s.searchActiveIndex);
  const cycle = useReplayStore((s) => s.cycleSearch);
  const setCurrentFrame = useReplayStore((s) => s.setCurrentFrame);
  const frames = useActiveFrames();
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo(() => buildSearchIndex(frames), [frames]);

  // Recompute results on query/options change.
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const hits = searchFrames(index, frames, query, { caseSensitive: cs, regex: re });
    setResults(hits);
  }, [query, cs, re, index, frames, setResults]);

  // Focus input when overlay opens.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      cycle(e.shiftKey ? -1 : 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      cycle(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cycle(-1);
    }
  };

  return (
    <div className="search-overlay" data-testid="search-overlay">
      <div className="search-input-row">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
          placeholder="Search frames…"
          data-testid="search-input"
        />
        <button
          className={`search-toggle ${cs ? 'active' : ''}`}
          onClick={() => setCs(!cs)}
          title="Case sensitive"
        >
          Aa
        </button>
        <button
          className={`search-toggle ${re ? 'active' : ''}`}
          onClick={() => setRe(!re)}
          title="Regex"
        >
          .*
        </button>
        <span style={{ font: '500 11px/14px var(--font-sans)', color: 'var(--text-secondary)' }}>
          {results.length === 0 ? '0' : `${activeIdx + 1}/${results.length}`}
        </span>
      </div>
      <div className="search-results">
        {results.slice(0, 50).map((frameIdx, i) => {
          const sp = frames[frameIdx];
          if (!sp) return null;
          return (
            <div
              key={frameIdx}
              className={`search-result ${i === activeIdx ? 'active' : ''}`}
              onClick={() => setCurrentFrame(frameIdx)}
              data-testid="search-result"
            >
              <span style={{ width: 36, color: 'var(--text-tertiary)' }}>#{frameIdx + 1}</span>
              <span className="search-result-snippet">{summarize(sp)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function summarize(sp: { action: { kind: string } & Record<string, any> }): string {
  const a = sp.action as any;
  if (typeof a.text === 'string') return a.text.slice(0, 80);
  if (typeof a.command === 'string') return a.command.slice(0, 80);
  if (typeof a.filePath === 'string') return a.filePath;
  if (typeof a.pattern === 'string') return a.pattern;
  return a.kind;
}
