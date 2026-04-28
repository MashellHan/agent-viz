import { describe, expect, it } from 'vitest';
import { parseBashFileOp } from '../src/replay/selectors/parseBashFileOp';

describe('parseBashFileOp (Pass C)', () => {
  it('returns null for unrecognized commands', () => {
    expect(parseBashFileOp('ls -la')).toBeNull();
    expect(parseBashFileOp('echo hello')).toBeNull();
    expect(parseBashFileOp('git status')).toBeNull();
  });

  it('parses rm with single path', () => {
    expect(parseBashFileOp('rm src/foo.ts')).toEqual({
      op: 'rm',
      paths: ['src/foo.ts'],
    });
  });

  it('parses rm with -rf flag and one path', () => {
    expect(parseBashFileOp('rm -rf build')).toEqual({
      op: 'rm',
      paths: ['build'],
    });
  });

  it('parses touch with single path', () => {
    expect(parseBashFileOp('touch new-file.md')).toEqual({
      op: 'touch',
      paths: ['new-file.md'],
    });
  });

  it('parses mkdir with -p flag', () => {
    expect(parseBashFileOp('mkdir -p src/auth')).toEqual({
      op: 'mkdir',
      paths: ['src/auth'],
    });
  });

  it('parses mv with src and dest', () => {
    const r = parseBashFileOp('mv old.ts new.ts');
    expect(r?.op).toBe('mv');
    expect(r?.paths).toEqual(['old.ts', 'new.ts']);
  });

  it('parses cp with src and dest', () => {
    const r = parseBashFileOp('cp src/a.ts dist/a.ts');
    expect(r?.op).toBe('cp');
    expect(r?.paths).toEqual(['src/a.ts', 'dist/a.ts']);
  });

  it('returns null for quoted paths (silent drop per AC36)', () => {
    expect(parseBashFileOp('rm "file with spaces.ts"')).toBeNull();
    expect(parseBashFileOp("touch 'quoted.ts'")).toBeNull();
  });

  it('returns null for piped/complex shell', () => {
    expect(parseBashFileOp('rm a.ts && rm b.ts')).toBeNull();
    expect(parseBashFileOp('rm $(cat list.txt)')).toBeNull();
    expect(parseBashFileOp('rm a.ts | tee log')).toBeNull();
    expect(parseBashFileOp('rm a.ts; rm b.ts')).toBeNull();
  });

  it('returns null for empty / whitespace input', () => {
    expect(parseBashFileOp('')).toBeNull();
    expect(parseBashFileOp('   ')).toBeNull();
  });
});
