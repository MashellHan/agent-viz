/**
 * parseBashFileOp — best-effort allow-list parser for `bash` spans whose
 * command is a single, simple file-op invocation: rm / mv / touch / cp / mkdir.
 *
 * Pass C of session-agent-detail iter-1 (Q-DEV-3 resolution).
 *
 * Design choices (deliberately conservative, see AC36):
 *  - Allow-list only the five canonical file-op verbs.
 *  - Allow only short flags (`-X`, `--long`) preceding the path argv.
 *  - Reject quoted args (`"…"`, `'…'`) — too many escape edge-cases to
 *    handle correctly; silently drop instead of mis-attributing a path.
 *  - Reject any shell composition characters (`|`, `&&`, `;`, `$()`,
 *    backticks, redirection `>`, `<`).
 *  - Accept up to two trailing path tokens (rm/touch/mkdir take one;
 *    mv/cp take two: src + dest).
 *
 * Returns `null` on any parse failure. Caller MUST NOT surface an error
 * (per AC36 — "Bash argv parse failure does not error or render placeholder").
 */

export type FileOp = 'rm' | 'mv' | 'touch' | 'cp' | 'mkdir';

export interface ParsedBashFileOp {
  op: FileOp;
  /** 1 path for rm/touch/mkdir; 2 paths (src, dest) for mv/cp. */
  paths: string[];
}

const ALLOW_LIST: ReadonlySet<FileOp> = new Set(['rm', 'mv', 'touch', 'cp', 'mkdir']);

// Composition / redirection characters that disqualify the command — any
// presence implies the parse target is not a simple single-op invocation.
const COMPOSITION_RE = /[|&;`$<>]|\|\|/;

export function parseBashFileOp(command: string): ParsedBashFileOp | null {
  if (!command) return null;
  const trimmed = command.trim();
  if (!trimmed) return null;

  // Reject any shell composition.
  if (COMPOSITION_RE.test(trimmed)) return null;
  // Reject quoted args (single OR double quotes anywhere).
  if (trimmed.includes('"') || trimmed.includes("'")) return null;

  // Tokenise on whitespace (we already excluded quoting + composition above).
  const tokens = trimmed.split(/\s+/);
  if (tokens.length === 0) return null;
  const verb = tokens[0];
  if (!ALLOW_LIST.has(verb as FileOp)) return null;
  const op = verb as FileOp;

  // Strip any leading flags (`-X`, `--long`).
  const args = tokens.slice(1).filter((t) => !t.startsWith('-'));
  if (args.length === 0) return null;

  // Verb-specific arity: mv/cp take 2 args; the rest take 1.
  if (op === 'mv' || op === 'cp') {
    if (args.length < 2) return null;
    return { op, paths: [args[0], args[1]] };
  }
  // rm / touch / mkdir — 1 path (we ignore extras to stay conservative).
  return { op, paths: [args[0]] };
}
