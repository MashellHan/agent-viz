# replay-detail-redesign — OPEN QUESTIONS

PM-seeded. Designer / Dev append answers as they go.

## Q-DESIGN-1 — counter set in MainAgentStrip
Spec calls for `<spans> · <files> · <tokens> · started <relative>`.
Is this the right four for the metadata line, or do we want
`<messages> · <tools> · <files> · <duration>`? Either is in-data.
Owner: Designer.

## Q-DESIGN-2 — "All" pill visual treatment
Same chip style as bucket pills (neutral color, e.g. `--color-fg-secondary`)
or a subtler text-only treatment to signal "no filter"? Spec accepts either;
Designer to pick.

## Q-DESIGN-3 — last-action breadcrumb format
Format proposed in spec: `last: Bash → npm test (12s ago)`. Designer to
confirm separator (`→` vs `·`), tense, and truncation rule for long argv.

## Q-DEV-RESET-FILTER — where to reset filter on session switch
AC7 requires `subAgentStatusFilter` resets to `null` when the user picks a
new session. Locus options:
- a) `useReplayStore.setSelectedSessionId` reducer (clean, central)
- b) `<AgentDetail>` mount/effect (local, easier to revert)
Spec defers to Dev. Acceptance is observable behavior, not implementation.

## Q-DEV-STUCK-CLASSIFIER — separate ticket, NOT in this feature's scope
`deriveSubAgentStatus.ts` buckets a Task subagent as `stuck` when:
- parent is live, AND
- no `subagent_return` span seen on parent timeline, AND
- max(span.timestamp) > 60_000ms ago

For Task subagents whose completion event lives on the *child* session's
JSONL (not synthesized into the parent's spans), this fires false-positive
"stuck" forever. Possible fixes (out of scope here):
- a) Synthesize a `subagent_return` on the parent when child session ends.
- b) Cross-reference child session terminal status during derivation.
- c) Add a 6th bucket "completed-elsewhere" for this specific case.

Owner: Dev, after this redesign ships. Tracked in roadmap as
`replay-subagent-status-classifier-fix`.
