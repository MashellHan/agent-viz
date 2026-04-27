import { describe, expect, it } from 'vitest';
import {
  pushCrumb,
  popCrumb,
  popToCrumb,
  activeCrumb,
  type Crumb,
} from '../src/replay/breadcrumb';

const a: Crumb = { sessionId: 'a', label: 'parent' };
const b: Crumb = { sessionId: 'b', label: 'dev' };
const c: Crumb = { sessionId: 'c', label: 'pm' };

describe('breadcrumb stack', () => {
  it('pushCrumb appends and rejects duplicate of last', () => {
    const s1 = pushCrumb([], a);
    expect(s1).toEqual([a]);
    const s2 = pushCrumb(s1, b);
    expect(s2).toEqual([a, b]);
    const s3 = pushCrumb(s2, b);
    expect(s3).toBe(s2); // unchanged reference
  });

  it('popCrumb removes the last entry', () => {
    expect(popCrumb([a, b, c])).toEqual([a, b]);
    expect(popCrumb([])).toEqual([]);
  });

  it('popToCrumb truncates to a given index', () => {
    const stack = [a, b, c];
    expect(popToCrumb(stack, 0)).toEqual([a]);
    expect(popToCrumb(stack, 1)).toEqual([a, b]);
    expect(popToCrumb(stack, 2)).toEqual([a, b, c]);
    expect(popToCrumb(stack, -1)).toBe(stack);
    expect(popToCrumb(stack, 99)).toBe(stack);
  });

  it('activeCrumb returns the top, or null', () => {
    expect(activeCrumb([])).toBeNull();
    expect(activeCrumb([a, b])).toEqual(b);
  });
});
