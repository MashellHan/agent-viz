/**
 * KbdHint — inline keyboard chip (e.g., "[Space]") with consistent styling
 * across empty states and tooltips. Multiple keys → render side by side.
 */
import type { ReactNode } from 'react';

export function KbdHint({ children }: { children: ReactNode }) {
  return <kbd className="kbd-hint">{children}</kbd>;
}

export function KbdHintRow({ keys }: { keys: string[] }) {
  return (
    <span className="kbd-hint-row" data-testid="kbd-hint-row">
      {keys.map((k, i) => (
        <span key={`${k}-${i}`}>
          {i > 0 && <span className="kbd-hint-sep"> / </span>}
          <KbdHint>{k}</KbdHint>
        </span>
      ))}
    </span>
  );
}
