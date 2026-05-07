# inspector-row-detail — Review

> Reviewer: 2026-05-07. Inputs: 00-spec, 02-design, 03-tech, 04-qa-report
> (PASS 17/17), `git diff HEAD` over `src/inspector/**`, `src/App.tsx`,
> `tests/inspectorRowPreview.test.ts`. Real-Tauri-shell evidence verified
> against `screenshots/06–08`.

## Verdict

**APPROVE_WITH_NITS**

The code is small, surgical, well-isolated, and matches Designer's
contract precisely. The pure formatter, `safeStringify` defense,
`sessionCwd` prop threading, and CSS scoping are all correctly
implemented. USER / ASSISTANT / THINKING regression surface is
genuinely untouched (different DOM branch). Only one true blocker-class
issue: a documentation drift between AC11 (spec) and shipped code that
was already flagged and explicitly delegated to me. Resolving that is a
doc edit, not a code change — so it does not gate merge.

## Blocking issues

None.

## Non-blocking nits

1. **Spec/code wording divergence at AC11 (DOC-ONLY)** — Spec AC11 reads
   "120 characters"; code ships `VALUE_CAP = 200` per Designer §Truncation
   recommendation, which both Dev (`03-tech` Known Limitations) and QA
   (`04-qa-report` Bugs Found §) explicitly flagged for Reviewer
   alignment. **Resolution**: I am accepting Designer's 200-char rationale
   (1100 px Inspector renders ~860 px @120; 200 fills usable real estate
   without crowding; CSS ellipsis still trims at column width;
   `title=fullText` preserves the un-capped contract). Action: PM should
   amend `00-spec.md` AC11 line 193 from "120 characters" to "200
   characters" and adjust the example bullet "clipped to 120 + …" to
   match. **No code change required.** I am leaving this for the next
   `/feature` retro / PM follow-up, not blocking the merge on it.

2. **Dead-code line in `AgentConversationBody.tsx:185-188`** — The hook
   `const sessionMeta = useReplayStore((s) => s.sessions.get(sessionId) ? null : null);` always
   returns `null`, and `void sessionMeta;` immediately drops it. This was
   left over from an earlier exploration for `subAgentStatus`. It is
   harmless (subscribes to no real data; selector returns the same `null`
   ref each call so no re-render churn) but it is misleading to future
   readers. Future cleanup: remove both lines.

3. **`capPreview.fullText` reassignment is hard to read** — Line 291:
   `fullText: p.fullText.length >= p.text.length ? p.fullText : p.text`.
   By construction `prose()` sets `fullText === text`, and `kv()` /
   `file_*` set `fullText` to the un-clipped raw. When the visible `text`
   is over `VALUE_CAP`, the post-slice `text.length === VALUE_CAP + 1`,
   and the original `fullText` (which equalled the pre-slice `text`) is
   strictly longer — so the `>=` branch always wins in practice. The
   ternary is correct but reads like defensive paranoia. Either an
   inline comment explaining the invariant, or simply `fullText:
   p.fullText` (since `prose()` already preserves the un-capped string),
   would be clearer. Non-blocking; tested behavior is correct.

4. **`App.tsx:567-571` rebuilds the cwd `Map` on every render** —
   acknowledged in Dev's `03-tech` Known Limitations; bounded list (≤
   hundreds of sessions); not a perf concern today. A `useMemo` keyed on
   `sessions` is the obvious follow-up if profiler ever surfaces it.

5. **`tool_other` `kv` rendering quotes string values
   (`"ls -la"`)** — Dev flagged this as a Designer call; I am leaving it
   as-is. The shell-style quoting reads correctly in the Inspector
   ("looks like a shell-quoted argument"), and bare strings would be
   ambiguous when the value contains spaces. No follow-up needed.

6. **`clip()` and `capPreview` return strings of length `max + 1`** —
   Both append `…` after slicing to `max`. This is a 1-char overshoot
   relative to a strict `max`. Spec AC11 wording ("clipped to 120 + …")
   and the test (`expect(r.text.length).toBe(VALUE_CAP + 1)`) both
   acknowledge this. Consistent; non-issue. Calling out so the next
   reader doesn't trip on it.

## Spec ↔ Implementation alignment

| AC | Spec contract | Code | Test coverage | Status |
|---|---|---|---|---|
| AC1 | bash full single-line | `bash` branch line 80-86 | `inspectorRowPreview.test.ts:27` | OK |
| AC2 | bash empty cmd → description | line 83-84 | line 39 | OK |
| AC3 | file_edit cwd-strip | `renderPath()` line 300-310 | line 71 | OK |
| AC4 | file_read offset/limit | line 87-98 | line 92 | OK |
| AC5 | dispatch never literal "subagent" | line 142-155 | line 146 + AC-text test | OK |
| AC6 | dispatch `<type>: <prompt-clip-60>` | line 145-147 | line 160 | OK |
| AC7 | tool_other empty toolName, never "tool" | line 209-246 | line 195 + AC-text test | OK |
| AC8 | tool_other with toolName | line 211-218 | line 209 | OK |
| AC9 | other 10+ kinds | branches per kind | 18+ cases line 271-412 | OK |
| AC10 | single-line ellipsis | CSS `.convo-row-tool .convo-row-summary` line 228-233 | e2e per-row CSS assert | OK |
| AC11 | 120-char cap + title | `VALUE_CAP = 200` (deviation accepted), `title=preview.fullText` | line 414-426 | OK with doc nit |
| AC12 | mono vs sans by data-mono | `data-mono` attr line 474, CSS lines 234-243 | e2e font-family assert | OK |
| AC13 | metaLine 3rd line | `metaLine(span)` line 463, render line 487-491 | e2e count assert | OK |
| AC14 | USER row unchanged | USER branch lines 444-458 (no formatter call) | computed-style assert | OK |
| AC15 | dispatch-preview uses new formatter | EmptyState line 412 (`<ConvoRow span={dispatch} sessionCwd={sessionCwd} />`) | code-path identity | OK |
| AC16 | scroll machine unchanged | lines 207-262 untouched | regression suite | OK |
| AC17 | real-Tauri-shell evidence | screenshots 06–08 | manual capture | OK |

Linkage is clean. Every AC has a code site and a test (unit, e2e, or
visual) producing the asserted behavior.

## Design system compliance

- **Tokens used**: `--font-mono` / `--font-sans` / `--text-primary` /
  `--text-secondary` / `--text-tertiary` / `--type-mono`-ish 12/18 / mono-sm
  11/16. All match Designer §4 and DESIGN-SYSTEM.md §Terminal-style
  action line. **No baked colors**, no baked font families.
- **Font sizes**: 12/18 mono, 13/18 sans, 11/16 mono-sm — directly
  Designer-spec'd; CSS values match `02-design` §4 letter-for-letter.
- **`data-mono` attribute** drives the per-kind boolean as designed
  (Designer §1 / §5). The 4-value `RowPreviewKind` enum stays in the
  formatter; renderer only cares about `kind === 'prose'` → sans else
  mono. Clean separation.
- **`tool_other` kv split** uses `.convo-row-summary-key` with
  `--text-secondary` per Designer §0 Q-DESIGN-2. Verified.
- **Design-system update**: Designer wrote `DESIGN_SYSTEM_UPDATED: no`
  with a deferred nice-to-have (extend §Terminal-style action line table
  to include `tool_other` + `unknown`). Not done in this ship; that is
  consistent with Designer's own classification and is fine. Logging it
  for the next design dispatch as a deferred follow-up (already on
  Dev's Follow-ups list in `03-tech`).

## Architecture impact

- New file `src/inspector/selectors/formatRowPreview.ts` — pure module,
  no React, no store. Mirrors the existing `src/replay/selectors/`
  shape established in `replay-page-refactor-v2`. Correct location per
  Q-DEV-1 (Inspector-local; promote later if a second consumer
  appears).
- Re-imports `metaLine` from `src/replay/flow/FlowNodeDom` unchanged.
  Confirmed it is exported and the import does not pull in heavy DOM
  components (the helper is co-located with the Flow node renderer but
  is itself a pure string function). No new bundle weight of note.
- Cross-session prop threading (App → Inspector → AgentConversationBody)
  for `sessionCwd` is the right move — Designer Q-DEV-3 explicitly
  prefers this over a store dependency. Alternative
  (`sessionMeta` lookup inside the formatter) would have made the
  formatter impure; rejected for the right reason.
- `ARCHITECTURE.md` does not need an update for this feature: no new
  IPC, no new store key, no new schema, no new pattern. Existing
  Inspector / selector / formatter conventions are followed.

## Test quality assessment

- **38 vitest cases, ≥1 per kind, AC-keyed**, plus genuinely useful edge
  cases (circular ref, multi-paragraph collapse, leading-`$` strip,
  outside-workspace path, malformed URL, value cap with both `text` and
  `fullText` length checks). The assertions are *behavioral* — they
  check exact output strings — not just "is defined". This is honest
  TDD evidence, not coverage padding.
- **`tool_other` priority-list** has a dedicated test (`pattern` wins
  over `foo`) confirming the deterministic ordering behavior, not just
  "first key" behavior. Important: this is the failure mode JS engines
  could disagree on, and the test pins it.
- **`safeStringify` circular-ref test** asserts `text.contains('<unrenderable>')`
  for an actually-circular input — defense is exercised, not just
  declared.
- **e2e `inspector-row-detail.spec.ts` (per QA)**: 6 cases including
  per-row guards `text.toLowerCase() !== 'subagent'` and
  `text.toLowerCase() !== 'tool'`. These are exactly the "never the bare
  type word" assertions from AC5/AC7. Right test for the right contract.
- **AC14 USER green-tint regression**: computed-style check on
  `border-left-color === 'rgb(52, 199, 89)'` rather than pixel-diff.
  Deterministic; appropriate given timestamps in transcript text.
- One minor gap: **MCP `ok=false · ERR` suffix** is unit-tested but not
  in the e2e fixture (acknowledged by QA in "Edge Cases NOT Verified").
  Acceptable — unit coverage suffices and a fixture mock would be
  contrived.

Overall test quality is genuinely high for this size of change.

## Recommendations for follow-up

1. **PM**: amend `00-spec.md` AC11 wording (120 → 200) and the
   "clipped to 120 + …" example bullet. Pure doc edit. (Logged as
   `inspector-row-detail-doc-fix` for the next milestone.)
2. **Designer**: extend `DESIGN-SYSTEM.md §Terminal-style action line`
   table to include `tool_other` (kv pattern) and `unknown` rows, so the
   third adopter (likely the iter-2 drilldown) doesn't re-derive. Already
   on Designer's own §8 nice-to-have list.
3. **Dev**: remove the dead `sessionMeta` selector in
   `AgentConversationBody.tsx:185-188` next time you touch that file.
   Also consider `useMemo` for `sessionCwdById` in App.tsx if a profiler
   pass surfaces App-render hot path.
4. **Future spec**: `inspector-row-drilldown` (iter-2) — click a row →
   expand to full payload. Already on PM's out-of-scope list; ready to
   intake when prioritized.

---

STATUS: APPROVE_WITH_NITS
REVIEW: /Users/mengxionghan/workspace/agent-viz/docs/features/inspector-row-detail/05-review.md
BLOCKERS: none
NITS: 6
SUMMARY: Surgical, well-isolated formatter + scoped CSS + correctly threaded sessionCwd prop. All 17 ACs delivered with honest behavioral tests (38 vitest + e2e per-row guards) and real-Tauri-shell evidence. The only spec/code divergence is the 120↔200 char cap, which Designer explicitly recommended and Dev/QA flagged for me; I accept Designer's rationale and ask PM for a doc-only AC11 amendment. Dead `sessionMeta` line and a couple of readability nits noted but non-blocking. Safe to merge.
