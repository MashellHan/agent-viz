# swimlane-retire — Review (iter-1)

## Verdict

**APPROVE_WITH_NITS**

The retire is honestly executed. `src/swimlane/` is gone, `CenterMode` is
narrowed to `'replay' | 'overview'` and the narrowing is locked at compile
time, the localStorage migration is synchronous + idempotent, ⌘2 routes to
Overview, and the typecheck / vitest / Tauri-build gates are all green. The
two QA-flagged Sev2 bookkeeping items (Q-PERF-1 OBVIATED + ROADMAP
`Retired`) have already been patched by Lead and were spot-verified on disk.
No blockers. A handful of Sev3 nits remain but none would embarrass the team
at merge.

## Blocking issues

None.

## Non-blocking nits (Sev3)

1. **`src/inspector/kindVerbs.ts:4`** — JSDoc still says
   `* Flow / Swimlane / Overview.` Already flagged by QA (bug list #3).
   One-line cosmetic fix. Worth taking before commit while it's fresh; not a
   hold.
2. **Duplicate keybinding branch in `src/App.tsx:133-140`** — ⌘2 and ⌘3
   handlers are byte-identical:
   ```ts
   } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '2') {
     e.preventDefault();
     setCenterMode('overview');
   } else if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === '3') {
     e.preventDefault();
     setCenterMode('overview');
   }
   ```
   Could be combined into `e.key === '2' || e.key === '3'`. Two-line save and
   removes a copy-paste-rot risk if ⌘3 ever needs to diverge again. Comment
   on the ⌘2 alias is the only thing that makes the duplication intentional;
   easy to keep that comment over a combined branch.
3. **JSDoc references the wrong default.** `App.tsx:53-56` comment says
   "Replay is now the default mode (re-promoted as primary surface); user
   choice persists to localStorage..." which is fine, but the surrounding
   comment block is now stale-mixed with a `swimlane-retire` reference; one
   readthrough cleanup pass would help future readers. Not load-bearing.
4. **Doc-comment hits in 6 source identifiers still mention "swimlane".**
   `App.tsx`, `ModeTabs.tsx`, `Inspector.tsx`, `hydrateCenterMode.ts`. All
   intentional (migration rationale + retirement bookkeeping). AC8 covers
   only runtime artifacts so this is compliant. Fine as-is — flagging only
   so a future grep for "swimlane" doesn't surprise the next maintainer.
5. **DESIGN-SYSTEM.md still carries ~270 LOC of swimlane vocabulary.**
   Designer deferred this to `design-system-cleanup` (Q-DESIGN-3) because
   surviving Flow / Replay surfaces alias `--lane-h-*`. Defensible; just
   make sure Q-DESIGN-3 actually gets onto the roadmap so this doesn't rot
   for six months.

## Spec ↔ Implementation alignment

| AC | Status | Reviewer note |
|---|---|---|
| AC1 `src/swimlane/` deleted | PASS | `ls src/swimlane` → No such file |
| AC2 zero `from .*swimlane` imports | PASS | only doc-comment hits remain |
| AC3 ModeTabs renders 2 tabs | PASS | source `ModeTabs.tsx:42-59` + screenshot 02 |
| AC4 ⌘2 → Overview | PASS | `App.tsx:133-137` + screenshot 03 |
| AC5 ⌘1 / ⌘3 unregressed | PASS | source + screenshots 02/04 |
| AC6 localStorage migration | PASS | hex-verified end-to-end in QA report; tested twice |
| AC7 `?mode=swimlane` coerces | PASS | `coerce()` handles it; 9 unit tests prove |
| AC8 no console "swimlane" mentions | PASS | console.txt clean |
| AC9 tooltip `Overview (⌘2 / ⌘3)` | PASS (source) | `ModeTabs.tsx:55` |
| AC10 Inspector OK in both modes | PASS | body driven by `selection.kind`, never `mode` |
| AC11 Q-PERF-1 OBVIATED | PASS (Lead-patched) | line 54 of overview-island PIPELINE-STATE.json |
| AC12 no swimlane Playwright specs | PASS | only `swimlaneRetire.*` retire-tests remain |
| AC13 ROADMAP `Retired` block | PASS (Lead-patched) | `### swimlane-live-view — RETIRED 2026-04-29` at line 21 |
| AC14 hero screenshot present | PASS | `screenshots/01-two-tab-strip-real-shell.png` |

**Deliberate spec divergence (acknowledged):** spec § Migration said
`'swimlane' → 'replay'`; shipped code does `'swimlane' → 'overview'`. Dev
documented this in `03-tech.md` § Spec → implementation divergence with a
sound rationale (parity with the ⌘2 keybinding alias; "Overview is the
spiritual successor to swimlane, not Flow"). Reviewer accepts. AC6/AC7
intent — "don't crash; replace the illegal value" — is satisfied either
way, and the Overview target is more consistent with the rest of the design.
Worth a one-line patch to `00-spec.md` to match shipped behavior so a future
reader doesn't get whiplash; non-blocking.

## Design system compliance

- ModeTabs uses existing `var(--accent-soft)` / `var(--accent)` tokens
  unchanged. No new CSS shipped. ✓
- Tab-strip rendering has no `nth-child` / `nth-of-type` selectors; CSS at
  `src/replay/replay.css:5-32` is flex-gap based and degrades cleanly from
  3 tabs → 2. ✓
- DESIGN-SYSTEM.md not touched (correct — would have broken Flow / Replay
  density-token aliases). Followup ticket Q-DESIGN-3 logged. ✓

## Architecture impact

- No new cross-feature pattern. `hydrateCenterMode` is a feature-local pure
  selector that lives next to the other replay selectors; consistent with
  the existing `src/replay/selectors/` convention.
- `ARCHITECTURE.md` update ("multi-session triage = sidebar Active tab; live
  per-session topology = Overview") was called out in 00-spec.md § Migration
  notes. **Spot-checked: not yet landed in `docs/ARCHITECTURE.md`.** Lead
  should patch as part of the ship-digest pass; tracking as a non-blocking
  follow-up.
- Two-way door is real (`git checkout e8a6295 -- src/swimlane/ …`).
  Validated.
- One subtle structural note (NOT a regression — pre-existing): `App.tsx:320`
  renders `<AgentDetail>` whenever `selectedSessionId` is non-null,
  regardless of `centerMode`. So ⌘2/⌘3 only meaningfully changes what mounts
  when no session is selected from the sidebar. This is unchanged from
  pre-retire behavior; just worth knowing — the user's "press ⌘2 from
  anywhere" mental model maps to "set centerMode to overview, but the
  observable effect depends on sidebar selection state."

## Test quality assessment

The new tests are honest:

- `tests/swimlaneRetire.hydrateCenterMode.test.ts` (9 cases): URL-wins,
  garbage URL fallthrough, swimlane→overview from URL, swimlane→overview
  from storage **plus persisted rewrite assertion** (the load-bearing
  contract — not just "did it return the right value", but "did it persist
  the migration so subsequent boots are clean"), no-storage default,
  no-URL-no-storage default, replay/overview happy paths. Each case is
  semantically distinct; none are tautological.
- `tests/swimlaneRetire.centerMode.test.ts` (4 cases) — the standout is the
  `Equals<CenterMode, 'replay' | 'overview'>` compile-time guard at line 22-27.
  This is the right primitive: anyone re-introducing `'swimlane'` to the
  union (or any other value) fails typecheck. The runtime cases re-assert
  AC6/AC7 in case the selector gets refactored, which is defensible
  belt-and-suspenders.

Net: −5 tests (7 swimlane removed, 2 retire added). The two retire tests
test stronger contracts than the 7 they replace, so the count drop is
healthy.

One observation: the keybinding contract (`⌘2 → 'overview'`) is asserted
by a hand-rolled `cmdKeyToMode` lookup table in
`swimlaneRetire.centerMode.test.ts:69-77` rather than by exercising the
real keydown handler in App.tsx. That's a documentation-test, not a
functional test — it would not catch a regression in the App.tsx handler.
The Playwright e2e (`flow-layout-redesign:61` "AC5/AC6 ModeTabs ⌘1/⌘2/⌘3
switch tabs (post swimlane-retire)") covers the actual handler path and
passes, so the gap is filled at the integration layer. Sev3 nit only.

## Recommendations for follow-up

1. **`kindVerbs.ts:4` doc-comment** — one-line patch (Sev3 #1). Take it
   before commit since it's a 5-second change.
2. **`00-spec.md` § Migration** — one-line update to reflect shipped target
   `'overview'` so the spec doesn't lie in the historical record.
3. **`docs/ARCHITECTURE.md`** — drop "Swimlane is the v0.2 hero" sentence,
   add the "multi-session triage = sidebar Active tab" replacement framing
   per 00-spec.md § Migration notes. Lead's ship-digest pass.
4. **Q-DESIGN-3 (`design-system-cleanup` micro-feature)** — schedule on
   ROADMAP so the swimlane-vocab cleanup actually happens.
5. **Q-DESIGN-2** — calendar reminder ~30 days post-ship to drop `⌘2` from
   Overview tooltip if muscle memory has rebuilt.

## Out of scope, follow-up (NEW ticket)

**`agent-viz` 10233-span session: Overview shows 0 active / 0 done / 0
failed / 0 stuck.** User screenshot 2026-04-28 evening shows the right
chrome but no sub-agents render in any status bucket — structurally wrong
for a 10k-span corpus where there are many sub-agent sessions with sidechain
spans. Almost certainly a `deriveOverviewModel` (or upstream
`deriveSubAgents`/`deriveSubAgentStatus`) defect — likely sub-agent
classification bug after sidechain join. Not in scope for `swimlane-retire`;
do **not** address here. File as next feature ticket via PM intake.

User-verbatim: "页面是这个意思了 但是没有展示出subagent 无论是什么标记的
数据有问题 active和done应该有很多" — "The page now shows the right idea, but
no sub-agents are rendering regardless of label — the data has a problem;
active and done should have many."

Suggested ticket title: `overview-subagent-classification-bug` —
`deriveOverviewModel` (or its sub-agent derivations) returns empty buckets
on a real 10k-span agent-viz session.

## One-line recommendation to Lead

**Commit.** Cosmetic patch `kindVerbs.ts:4` and the 00-spec.md migration
target sentence inline before `git commit` if you want a clean ship; both
are <30 s edits. Otherwise approve as-is — none of the nits are merge
blockers.
