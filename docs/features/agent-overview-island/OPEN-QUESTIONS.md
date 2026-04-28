# OPEN QUESTIONS — agent-overview-island

> Mirror of `00-spec.md` § Open Questions. Append-only. Sev1 = blocker;
> Sev2 = follow-up; Sev3 = nice-to-have.

## For Designer (resolve in `02-design.md`)

- **Q-DESIGN-1** [Sev1] Spring constants for the four morph cases:
  child enter, child exit, card → expanded panel, topology swap on
  session switch. Provide stiffness / damping / mass triplets and a
  visual reference (or motion design tool export).
- **Q-DESIGN-2** [Sev2] Should the main-agent card be visually larger
  than sub-cards (PM lean: yes, ~1.2×), or uniform with hierarchy
  signaled only by edges? Pick one and motivate.
- **Q-DESIGN-3** [Sev2] Grandchild handling — render as "+1 nested"
  pip on parent (PM's iter-1 default) or render second-tier
  topology too? Affects layout complexity. iter-1 ships with the
  pip if undecided.
- **Q-DESIGN-4** [Sev3] Should we adopt the existing Replay edge
  particle animation, or design a new visual? Concern: with up to
  20 active edges Replay's particle may read as noisy.

## For Dev (resolve in `03-tech.md`)

- **Q-DEV-1** [Sev1] Verify the existing `subscribe_session_updated`
  push channel delivers ≤500ms p95 freshness end-to-end. If a
  debounce/coalesce step on the Rust side throttles it, document
  the actual cadence and decide: tighten the debounce, or accept
  the looser bound and log Q-PERF-2 as a follow-up.
- **Q-DEV-2** [Sev2] Where does the `OverviewModel` selector live?
  PM recommends `src/replay/selectors/overviewModel.ts` co-located
  with the agent-topology selectors AgentDetail already owns. Do
  not fork the topology derivation.
- **Q-DEV-3** [Sev2] Animation library choice: Framer Motion (heavy
  but the spring API matches Dynamic Island most directly), React
  Spring, or hand-rolled `requestAnimationFrame` springs? Justify
  bundle-size impact in `03-tech.md`.

## Sev2 follow-up tickets (NOT this feature)

- **Q-PERF-1** [Sev2] Swimlane is reported laggy + visually unclear.
  Profile and triage in a separate ticket. Likely culprits: per-
  frame redraw of full SVG, no virtualization on lane count, dot
  density at high cadence. Owner: TBD; surface in next
  `/roadmap-add` cycle as `swimlane-perf-pass`.
