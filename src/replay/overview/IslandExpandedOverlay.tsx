/**
 * IslandExpandedOverlay — morphed-from-card 480 × 320 panel for a single
 * sub-agent. Designer §9.
 *
 * Spring: SPRING_CARD_EXPAND. Other cards dim 40 % via parent CSS toggling
 * `[data-expanded="true"]` on the Island root. Esc closes (AC26).
 *
 * Accessibility: `role="region"`, focus moves to the close button on open
 * (Designer §9 final paragraph). NOT a modal — sidebar/ModeTabs remain
 * interactive.
 *
 * Origin bbox: caller captures synchronously in the click handler (per
 * Designer's risk note in §16) and passes via `originBox`. We use it to
 * place the panel and to seed the FLIP transform.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { KindIcon } from '../../components/KindIcon';
import type { OverviewChild } from '../selectors/deriveOverviewModel';
import { REDUCED_MOTION_TWEEN, SPRING_CARD_EXPAND } from './springs';

export interface OriginBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Props {
  child: OverviewChild;
  /** Card bounding box at click time (page coordinates). */
  originBox: OriginBox;
  onClose: () => void;
  /** Optional: jump to Replay focused on this sub-agent's first span. */
  onOpenInReplay?: () => void;
}

const PANEL_W = 480;
const PANEL_H = 320;

export function IslandExpandedOverlay({ child, originBox, onClose, onOpenInReplay }: Props) {
  const reduceMotion = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'r' && onOpenInReplay) {
        e.preventDefault();
        onOpenInReplay();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, onOpenInReplay]);

  // Anchor target panel near the original card; clamp to viewport.
  const targetX = Math.max(16, Math.min(originBox.x, window.innerWidth - PANEL_W - 16));
  const targetY = Math.max(16, Math.min(originBox.y, window.innerHeight - PANEL_H - 16));

  const transition = reduceMotion
    ? REDUCED_MOTION_TWEEN
    : { type: 'spring' as const, ...SPRING_CARD_EXPAND };

  return (
    <motion.div
      className="island-expanded-overlay"
      data-testid="island-expanded-overlay"
      role="region"
      aria-label={`${child.agentType || 'sub-agent'} details`}
      initial={
        reduceMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              x: originBox.x,
              y: originBox.y,
              width: originBox.width,
              height: originBox.height,
            }
      }
      animate={
        reduceMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              x: targetX,
              y: targetY,
              width: PANEL_W,
              height: PANEL_H,
            }
      }
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={transition}
      style={{ position: 'fixed', top: 0, left: 0, zIndex: 1000 }}
    >
      <header className="island-expanded-overlay__header">
        <span className="t-mono-sm">{child.agentType || 'sub-agent'}</span>
        <span className={`badge badge-${child.status} t-micro`} data-testid="overlay-status">
          {child.status.toUpperCase()}
        </span>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="island-expanded-overlay__close"
          aria-label="Close (Esc)"
          data-testid="overlay-close"
        >
          ✕ Esc
        </button>
      </header>
      <div className="island-expanded-overlay__body">
        <div className="t-meta t-secondary">
          {child.filesTouchedCount} files touched
        </div>
        {child.currentTool && (
          <div className="island-expanded-overlay__tool t-body" data-testid="overlay-tool">
            <KindIcon kind={child.currentTool.kind} size={14} />
            <span>{child.currentTool.kind}{child.currentTool.primaryArg ? ` · ${child.currentTool.primaryArg}` : ''}</span>
          </div>
        )}
        {child.currentFile && (
          <div className="t-meta t-secondary file-left-ellipsis" data-testid="overlay-file">
            {child.currentFile}
          </div>
        )}
      </div>
      {onOpenInReplay && (
        <footer className="island-expanded-overlay__footer">
          <button
            type="button"
            onClick={onOpenInReplay}
            className="t-body"
            data-testid="overlay-open-replay"
          >
            Open in Replay →
          </button>
        </footer>
      )}
    </motion.div>
  );
}
