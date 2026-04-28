# Pre-compact snapshot — sidebar-title-project

_Captured: 

This file was written by the PreCompact hook just before Lead's context
was compacted. The post-compact Lead session should read this first to
understand what was in flight.

## PIPELINE-STATE.json (snapshot)

```json
{
  "$schema_note": "Pipeline state for one feature. Lead writes after every phase transition.",
  "slug": "sidebar-title-project",
  "brief": "sidebar active session row: line1 = derived title (current behavior), line2 = project name (cwd basename) shown prominently as primary metadata; demote current cwd-full-path/branch/spans/relTime to line3 or tooltip. Both title AND project must be clearly visible in the active session list.",
  "started_at": "2026-04-28T00:00:00Z",
  "status": "in_progress",
  "current_iteration": 1,
  "current_phase": "designer",
  "phases": {
    "pm": {
      "doc": "00-spec.md",
      "iterations": [
        {
          "n": 1,
          "status": "done",
          "started_at": "2026-04-28T00:05:00Z",
          "completed_at": "2026-04-28T09:30:45Z",
          "summary": "3-line layout spec (title / bold project / muted meta), row 56→72px, deriveProjectLabel selector w/ COMMON_LEAF parent-disambig, plain bold for v1.",
          "retry_count": 0,
          "max_retries": 3
        }
      ]
    },
    "designer": {
      "doc": "02-design.md",
      "iterations": []
    },
    "dev": {
      "doc": "03-tech.md",
      "iterations": []
    },
    "qa": {
      "doc": "04-qa-report.md",
      "iterations": []
    },
    "reviewer": {
      "doc": "05-review.md",
      "iterations": []
    }
  },
  "lead_decisions": [],
  "open_questions": [
    "Q-PM-2: configurable monorepo disambig — backlog only"
  ],
  "history": [
    {
      "agent": "pm",
      "at": "2026-04-28T09:30:45Z",
      "handoff_logged": true
    },
    {
      "agent": "dev",
      "at": "2026-04-28T09:43:37Z",
      "handoff_logged": true
    },
    {
      "agent": "qa",
      "at": "2026-04-28T10:01:58Z",
      "handoff_logged": true
    },
    {
      "agent": "dev",
      "at": "2026-04-28T10:04:56Z",
      "handoff_logged": true
    },
    {
      "agent": "dev",
      "at": "2026-04-28T10:07:22Z",
      "handoff_logged": true
    }
  ],
  "ships": []
}
```

## HANDOFFS.md (last 60 lines)

```markdown

Let me check existing tests structure.
Standard test code, no malware. Let me check if there's a session-level `firstUserMessage` field, or any preview-spans cache.
No preview field on Session. The replay store caches frames per active session. So we can use those cached frames when present.

Approach: a `titleFor(s)` callback in App.tsx that:
- Pulls cached frames from `useReplayStore` (subscribe to `sessions` Map).
- Calls `deriveTitle(s, frames ?? [])`.
- The callback handles both cases.

Then in SessionList, add collision-avoidance: when `derived.title === project.label` AND `derived.source === 'cwd'`, suppress the title line (render placeholder) so the user never sees duplicate text.

Let me write tests first (TDD). I'll add tests to existing `tests/SessionList.test.tsx` for collision behavior, plus an App-level integration test for the wiring.
Standard type definitions, no malware.

Now let me design the fix. The collision happens when title source is `cwd` and equals project label. Best UX: when collision detected, render a tertiary placeholder for line 1 like "(no preview)" so the eye still has 3 visual rows but doesn't see duplication. This preserves layout (72px) and signals "no first-message preview yet".

Let me proceed with TDD. First, write failing tests, then implement.
Now run tests to confirm the new tests fail (RED).
RED confirmed. Now implement the fix in SessionList.tsx.
Let me check the typecheck output to see what the hook caught.
Pre-existing typecheck errors aside, the new error is `titleDisplay` unused — I haven't wired it into JSX yet. Let me update the JSX render and also wire the data attribute.
Need to look at the existing titles test to update it for collision behavior.
Standard test file, no malware. Two existing tests collide with my fix because they use cwds (`/a/b/myapp`, `/Users/me/code/myapp`) where basename equals project label. Let me update these tests to reflect new contract — use cwds where basename differs from project label, OR explicitly verify the collision sentinel.

Test 1 (`renders the cwd-basename derived title`): Need a cwd where basename ≠ project label. Use a parent-disambig case so title=`src` and project=`agent-viz/src` differ. Or just use a different cwd. Actually simplest: change cwd to one that doesn't trip COMMON_LEAF, then basename will be the title and project, so it collides. Switch to assert collision behavior, since that IS the new contract.

Better: split into two cases — assert the collision sentinel for cwd-basename fallback (the new behavior), and a separate disambig case for non-collision.
GREEN. Now wire `titleFor` in App.tsx using the cached frames in the replay store.
The unused import is the issue — `deriveTitle` not yet used. Let me wire it now in the same edit by adding the titleFor callback and passing it to SessionList.
Standard app code, no malware concerns. Now add a `titleFor` callback. I'll subscribe to the replay store's `sessions` Map identity so updates re-render. But subscribing to the whole Map can cause unnecessary renders. Use `useReplayStore((s) => s.sessions)` — fine because zustand will re-render only when Map identity changes (which it does on enterReplay).
`titleFor` declared but not yet passed to SessionList. Let me wire it.
Clean typecheck. Now run the full test suite.
All 463 tests pass. (Note: the pre-existing Bug-X1 flaky test isn't reproducing here in isolation — also out of scope.) Let me also add a CSS rule for the placeholder so it visually mutes.
Now build verification.
Build clean. Now update 03-tech.md with iter-2 notes.
Final verification round.
All green.

```
STATUS: DONE
TECH_DOC: /Users/mengxionghan/workspace/agent-viz/docs/features/sidebar-title-project/03-tech.md
FILES_TOUCHED:
  - /Users/mengxionghan/workspace/agent-viz/src/App.tsx
  - /Users/mengxionghan/workspace/agent-viz/src/components/SessionList.tsx
  - /Users/mengxionghan/workspace/agent-viz/src/App.css
  - /Users/mengxionghan/workspace/agent-viz/tests/SessionList.test.tsx
  - /Users/mengxionghan/workspace/agent-viz/tests/sessionDetail.SessionList.titles.test.tsx
  - /Users/mengxionghan/workspace/agent-viz/docs/features/sidebar-title-project/03-tech.md
TESTS_PASSING: 463/463 vitest (full suite)
  - tests/SessionList.test.tsx (18 incl. 4 new Bug-X2 tests)
  - tests/sessionDetail.SessionList.titles.test.tsx (4 reworked)
ARCHITECTURE_PROPOSAL: none
SUMMARY: Two-line defence for Bug-X2. (1) App.tsx now wires titleFor by reading the replay store's per-session frame cache and calling deriveTitle(s, frames) so titles upgrade to the first-user-message whenever a session has been hydrated. (2) SessionList itself detects the title==project collision (cwd-source title equal to project label) and renders `(no preview)` with `data-title-collision="suppressed"` plus a muted CSS rule. Trade-off: titles only become real previews after a session is hydrated into the replay store; an eager preview IPC is filed as P2 follow-up sidebar-title-eager-preview.
NEXT: qa
RISKS:
  - Re-shoot the iter-1 hero screenshots — they all captured the duplicate. Verify the placeholder reads cleanly in both themes and that real-shell rows show the upgrade after the user clicks/Replays a session.
  - Confirm collision sentinel does NOT fire for sessions whose first-user-message just happens to equal the cwd basename (e.g. user typed `agent-viz` as a literal first message). Current logic only suppresses when source==='cwd', so this is correct, but worth a smoke check.
  - Verify perf: titleFor depends on the replay store's `sessions` Map identity; ensure SessionList does not thrash when the store updates an unrelated session (the Map identity changes on every enterReplay, so all visible rows re-derive — acceptable at sidebar sizes but worth monitoring).
```
```

## OPEN-QUESTIONS.md

(none)

## Resume protocol

1. Read `PIPELINE-STATE.json` for exact `current_phase`.
2. Read this file's HANDOFFS tail for the last subagent's verdict.
3. Read the current-phase doc (e.g. `03-tech.md` if Dev just finished).
4. Read `LEAD-SCRATCHPAD.md` for any pre-compact notes the previous Lead left.
5. Resume from `current_phase` — do NOT re-run completed phases.
