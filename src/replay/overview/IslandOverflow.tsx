/**
 * IslandOverflowPill + IslandOverflowModal — Many-state (>20 sub-agents)
 * affordances for collapsing completed children.
 *
 * Designer §2D + §11:
 *  - `<IslandOverflowPill>`: 24 px pill `+ N completed earlier ⌄` rendered
 *    inside the Island in Many state. Click → `IslandOverflowModal`.
 *  - `<IslandOverflowModal>`: 720 × 480 modal panel listing collapsed
 *    children as a paged grid of mini-cards. Esc closes. Click outside
 *    closes. NOT a morph — discrete affordance for the >20 case.
 */

import { useEffect, useRef } from 'react';
import type { OverviewChild } from '../selectors/deriveOverviewModel';

export interface IslandOverflowPillProps {
  count: number;
  onClick: () => void;
}

export function IslandOverflowPill({ count, onClick }: IslandOverflowPillProps) {
  if (count <= 0) return null;
  return (
    <button
      type="button"
      className="island-overflow-pill"
      data-testid="island-overflow-pill"
      onClick={onClick}
      aria-label={`${count} completed sub-agents`}
    >
      + {count} completed earlier ⌄
    </button>
  );
}

export interface IslandOverflowModalProps {
  open: boolean;
  items: readonly OverviewChild[];
  onClose: () => void;
}

export function IslandOverflowModal({ open, items, onClose }: IslandOverflowModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    // Move focus into the modal for keyboard accessibility.
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="island-overflow-modal-backdrop"
      data-testid="island-overflow-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className="island-overflow-modal"
        data-testid="island-overflow-modal"
        role="dialog"
        aria-label="Completed sub-agents"
        tabIndex={-1}
      >
        <header className="island-overflow-modal__header">
          <span className="t-title">Completed sub-agents ({items.length})</span>
          <button
            type="button"
            onClick={onClose}
            className="island-overflow-modal__close"
            aria-label="Close"
          >
            ✕ Esc
          </button>
        </header>
        <div className="island-overflow-modal__grid" role="list">
          {items.map((c) => (
            <div
              key={c.id}
              role="listitem"
              data-testid="overflow-mini-card"
              className={`overflow-mini-card overflow-mini-card-${c.status}`}
            >
              <span className="t-mono-sm">{c.agentType || 'sub'}</span>
              <span className={`badge badge-${c.status} t-micro`}>{c.status.toUpperCase()}</span>
              <span className="t-micro t-tertiary">{c.filesTouchedCount} files</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
