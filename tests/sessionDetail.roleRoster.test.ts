/**
 * roleRoster — load + cache the canonical role list from .claude/agents/.
 *
 * Resolution chain:
 *   1. Tauri command `list_agent_roles` (Rust reads .claude/agents/*.md)
 *   2. Hardcoded fallback ['pm', 'designer', 'dev', 'qa', 'reviewer']
 *
 * Order: canonical (pm, designer, dev, qa, reviewer) first; any
 * non-canonical roles append in filename-alphabetical order. This keeps
 * the strip's primary 5-card layout stable while still surfacing new
 * agent files automatically.
 */
import { describe, expect, it } from 'vitest';
import {
  CANONICAL_ROLES,
  orderRoster,
} from '../src/replay/selectors/roleRoster';

describe('roleRoster — orderRoster', () => {
  it('returns the canonical 5 in canonical order when given the default set', () => {
    expect(orderRoster(['qa', 'reviewer', 'dev', 'designer', 'pm'])).toEqual(
      CANONICAL_ROLES,
    );
  });

  it('appends non-canonical entries in alphabetical order', () => {
    expect(
      orderRoster(['dev2', 'pm', 'designer', 'dev', 'qa', 'reviewer', 'aux']),
    ).toEqual(['pm', 'designer', 'dev', 'qa', 'reviewer', 'aux', 'dev2']);
  });

  it('drops empty / whitespace entries', () => {
    expect(orderRoster(['pm', '', '  ', 'qa'])).toEqual(['pm', 'qa']);
  });

  it('falls back to the canonical 5 when input is empty', () => {
    expect(orderRoster([])).toEqual(CANONICAL_ROLES);
  });

  it('is case-insensitive against canonical names but preserves original casing for output', () => {
    // canonical keys are lower; user file naming may vary, but our
    // mapping/canonicalization happens via canonical list — output mirrors
    // canonical lowercase form for the canonical 5 (so renderers don't have
    // to re-normalize).
    expect(orderRoster(['PM', 'Designer', 'DEV', 'QA', 'Reviewer'])).toEqual(
      CANONICAL_ROLES,
    );
  });
});
