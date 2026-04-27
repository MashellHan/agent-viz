# Open Questions — session-foundation

Each question has a current best assumption used in the spec. Designer / Dev should
revisit and either confirm or escalate.

---

## Q1. Claude Code jsonl version drift

**Question**: The `version` field appears on every jsonl entry. How much does the
schema vary across Claude Code releases?

**Assumption used in spec**: Parser is tolerant — unknown fields are ignored, unknown
entry types fall through to `AgentAction.kind = 'unknown'` with a `reason` string. We
surface an "N entries unparsed" count in the UI, treated as a first-class state by
Designer (not an error toast).

**To resolve**: Dev should sweep ≥3 distinct jsonl directories (different Claude Code
release versions) and report `version` distribution + any field shape diffs.

---

## Q2. Skill detection signal

**Question**: How are Claude Code Skills represented in jsonl? Empirically they
appear as Task tool dispatches, but the on-the-wire signal that distinguishes a
"skill" from a generic sub-agent isn't documented.

**Assumption used in spec**: Detect via tool name prefix or `tool_input` markers
(`Skill:` prefix is the working hypothesis from the Skill tool definition we've
seen). If detection is unreliable, the variant collapses into `tool_other` —
Catalog (v0.4) feature spec must absorb that risk and not block on v0.2.

**To resolve**: Dev finds 5 real sessions where a Skill was invoked and reports
the exact field shape. If the signal is unreliable, escalate back to PM for a
spec amendment.

---

## Q3. `endedAt` semantics

**Question**: When is a session truly "ended"? File-watcher heuristics
(no writes for >60min) are wrong if Claude Code is paused waiting for the user.

**Assumption used in spec**: Until v0.5 hook bridge ships `SessionEnd`, the
`ended` badge means "no writes for >60min." We document this honestly in any
tooltip / hover. Designer should not show `ended` as a hard terminal state.

**To resolve**: PM revisits when v0.5 spec lands; until then, the heuristic
holds.

---

## Q4. Sub-agent jsonl location

**Question**: Today, sidechain (sub-agent) spans live in the parent jsonl with
`isSidechain: true`. If Claude Code ever splits sub-agents into separate files,
our list / IPC must handle joining.

**Assumption used in spec**: Sidechain spans group under the parent session in
the list view (no separate row). If a future child sessionId appears, we add a
parent linkage but do not surface child as its own session.

**To resolve**: No action needed unless Claude Code changes layout. Track via
a soft-watch on jsonl directory structure during Dev.

---

## Q5. SQLite vs in-memory cache

**Question**: Do we need any persistent cache for v0.2, or pure in-memory + file
watcher is sufficient?

**Assumption used in spec**: Pure in-memory. SQLite is v0.6 (F8.6) per existing
PRD. We back this with the < 2s cold-launch acceptance criterion at 500
sessions; if Dev shows we miss it on real machines, escalate.

**To resolve**: Dev validates the perf budget on a real `~/.claude/projects/`
with ≥200 sessions early in implementation; if budget breaks, PM will scope a
minimal in-process cache (LRU of parsed sessions) — NOT promote SQLite forward.
