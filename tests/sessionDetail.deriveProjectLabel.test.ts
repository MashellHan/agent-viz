import { describe, expect, it } from 'vitest';
import { deriveProjectLabel } from '../src/replay/selectors/deriveProjectLabel';

describe('deriveProjectLabel', () => {
  describe('null / empty cwd', () => {
    it('returns (no project) for null', () => {
      const r = deriveProjectLabel(null);
      expect(r).toEqual({ label: '(no project)', source: 'missing', tooltip: null });
    });
    it('returns (no project) for undefined', () => {
      const r = deriveProjectLabel(undefined);
      expect(r).toEqual({ label: '(no project)', source: 'missing', tooltip: null });
    });
    it('returns (no project) for empty string', () => {
      const r = deriveProjectLabel('');
      expect(r).toEqual({ label: '(no project)', source: 'missing', tooltip: null });
    });
    it('returns (no project) for root "/"', () => {
      const r = deriveProjectLabel('/');
      expect(r.label).toBe('(no project)');
      expect(r.source).toBe('missing');
    });
  });

  describe('plain basename (AC-8, AC-11, AC-15)', () => {
    it('plain basename in deep path', () => {
      const r = deriveProjectLabel('/a/b/agent-viz');
      expect(r).toEqual({
        label: 'agent-viz',
        source: 'basename',
        tooltip: '/a/b/agent-viz',
      });
    });
    it('plain basename single-segment path /foo', () => {
      const r = deriveProjectLabel('/foo');
      expect(r.label).toBe('foo');
      expect(r.source).toBe('basename');
    });
    it('trailing slash trimmed (/foo/bar/ → bar)', () => {
      const r = deriveProjectLabel('/foo/bar/');
      expect(r.label).toBe('bar');
      expect(r.source).toBe('basename');
    });
  });

  describe('parent-disambig (AC-9, AC-10, AC-14)', () => {
    it('src under agent-viz disambiguates', () => {
      const r = deriveProjectLabel('/a/b/agent-viz/src');
      expect(r).toEqual({
        label: 'agent-viz/src',
        source: 'parent-disambig',
        tooltip: '/a/b/agent-viz/src',
      });
    });
    it('packages under monorepo disambiguates', () => {
      const r = deriveProjectLabel('/a/b/monorepo/packages');
      expect(r.label).toBe('monorepo/packages');
      expect(r.source).toBe('parent-disambig');
    });
    it('common leaves: lib, app, apps, crates, tests, docs, examples, scripts, tmp', () => {
      for (const leaf of ['lib', 'app', 'apps', 'crates', 'test', 'tests', 'docs', 'examples', 'scripts', 'tmp']) {
        const r = deriveProjectLabel(`/work/myproj/${leaf}`);
        expect(r.label).toBe(`myproj/${leaf}`);
        expect(r.source).toBe('parent-disambig');
      }
    });
    it('src directly under "/" cannot disambig — labels as src/basename', () => {
      // parent of /src is "/" → no parentBase → fall back to basename
      const r = deriveProjectLabel('/src');
      expect(r.label).toBe('src');
      expect(r.source).toBe('basename');
    });
  });

  describe('long basename', () => {
    it('returns the long label as-is (display layer mid-ellipsizes)', () => {
      const long = 'a'.repeat(60);
      const r = deriveProjectLabel(`/x/${long}`);
      expect(r.label).toBe(long);
      expect(r.source).toBe('basename');
    });
  });
});
