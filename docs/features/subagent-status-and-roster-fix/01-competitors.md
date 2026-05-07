# Competitive analysis — sub-task status & role mapping

How do other agent-observability tools answer the two questions this hotfix
is solving:
1. How do they determine whether a sub-task / sub-agent span is
   **running, done, or failed**?
2. How do they map a child span's `agentType` (or analogue) to a
   **role / persona** that the user can recognise?

---

## Competitors surveyed

### 1. Arize Phoenix — OpenTelemetry-canonical, no auto-aggregation

**URL**: <https://github.com/Arize-ai/phoenix/discussions/9635>
**Also**: <https://oneuptime.com/blog/post/2026-02-06-otel-span-status-correct-error-classification/view> (OTel reference)

**How they status spans**:
- Pure OpenTelemetry: each span carries one of `UNSET` / `OK` / `ERROR`,
  set by the instrumentation library or app code. The bucket comes from
  the SDK at span end; no UI inference layer.
- **Trace-level status comes from the root span only** — Phoenix
  deliberately does NOT aggregate child statuses (PR #6814 changed this
  on the rationale "child span errors are often not true/final errors
  for the entire trace"). Maintainer confirms: error propagation must
  be set explicitly on the root by your code.

**What they do well**:
- The status semantic is decoupled from the UI: instrumentation owns
  the truth, the renderer just displays it. Zero heuristics, zero
  ambiguity.
- `UNSET` is a real third state, not silently coerced to OK — so an
  in-flight span doesn't lie about success.

**What they do badly / miss**:
- No native concept of "agent role / persona". A trace is a tree of
  spans named whatever your code named them; you have to join via
  custom OTel attributes if you want anything resembling a role roster.
- The "trace OK despite failed child" footgun is real — users in the
  linked discussion are surprised by it.

**Relevance to us**: validates Layer 1 of our fix. We're effectively
implementing the OTel discipline ("instrumentation tells the UI; UI
doesn't infer") for the Claude Code jsonl substrate. Our 60-s
heuristic is an `UNSET → ?` interpretation hack we are demoting to
last-resort, mirroring Phoenix's discipline.

---

### 2. LangSmith — running/success/error with explicit lifecycle, in-flight states

**URL**: <https://www.langchain.com/articles/agent-observability>
**Also**: <https://support.langchain.com/articles/2533314105-how-to-trace-agent-activity-inside-a-langsmith-sandbox> (in-flight semantics)

**How they status spans**:
- Three lifecycle states per span: `running` / `success` / `error`,
  captured by the SDK at span open / close.
- Critically: a span left un-flushed at process exit **stays `running`
  forever** — LangSmith does not auto-time-out. They surface this as
  a known footgun (the sandbox doc explicitly tells users to
  `client.flush()` in a `finally` block).
- Multi-turn agent traces: each tool / sub-agent call is its own span
  with its own status; users filter the trace list by status.

**What they do well**:
- First-class `running` state — no heuristic needed to distinguish
  "in progress" from "stuck".
- Status-filterable trace list (running / success / error pills),
  exactly the UX we have on the SUB-AGENTS chip bar.

**What they do badly / miss**:
- The "left running forever" failure mode is structurally similar to
  our Bug 1: when the writing side never emits a close event, the
  reader can't tell. LangSmith punts back to the user
  (`client.flush()`); we punt back to a 60-s heuristic. Neither is
  great, but both are honest about being a fallback.
- No notion of `agentType` → persona; you tag spans with custom
  metadata if you want a "Designer" filter.

**Relevance to us**: validates the 5-bucket taxonomy
(`active` / `stuck` / `done` / `failed` / `idle`). We have one extra
bucket (`stuck`) precisely because our substrate (jsonl files with no
explicit close marker) can't distinguish "in progress" from "writer
crashed". Acceptable as a tiebreaker; not as the default.

---

### 3. Langfuse — typed observations + level field, manual status

**URL**: <https://langfuse.com/docs/observability/features/observation-types>

**How they status spans**:
- Observations carry a **type** (`tool` / `embedding` / `generation` /
  `span`) AND a separate **level** (`DEBUG` / `DEFAULT` / `WARNING` /
  `ERROR`) plus an optional `statusMessage`.
- Auto-classification: integrating with LangChain auto-sets `tool` for
  `@tool`-decorated methods.
- Multi-tool observations have known display gaps (GitHub discussion
  #12987) — bucketing by type at the UI is fragile.

**What they do well**:
- Separating **type** (what kind of work) from **level** (how it went)
  is exactly the abstraction we want: our `agentType` (role) and
  `subagent_return.ok` (status) are the same factoring.
- Auto-classification via decorator means the user never has to set
  the type manually — analogous to our hook writing the join table.

**What they do badly / miss**:
- The auto-classifier is fragile for novel tool patterns (the linked
  bug shows multi-tool flows landing in only one observation type).
  Mirrors our risk: if our hook misses a dispatch, Layer 3 / 4 / 5
  must catch it.
- No first-class "persona" — the `type` field is about the *kind* of
  call, not the *agent identity*.

**Relevance to us**: validates the layered fallback strategy.
Langfuse's observation-type integration ships with multiple capture
paths (auto, decorator, manual `as_type`); we ship 3 (hook table,
meta.json, OTHER fallback). The principle — never let one capture
path be load-bearing — is the same.

---

### 4. Braintrust — span hierarchy, generic status, no native persona

**URL**: <https://www.braintrust.dev/docs/observability>
**Also**: <https://www.braintrust.dev/articles/agent-observability-tracing-tool-calls-memory>

**How they status spans**:
- SDK-instrumented spans inherit standard OTel status semantics (OK /
  ERROR / UNSET).
- Multi-step agent runs traced as nested spans; sub-agent handoffs
  are first-class concepts in their agent-observability article but
  the doc-page itself focuses on quickstart / SDK boilerplate.
- "Persona" is RBAC for the *humans*, not the agents — we found no
  native agent-role taxonomy.

**What they do well**:
- Sub-agent handoff is a first-class concept in their thought
  leadership ("captures the full execution flow… including sub-agent
  handoffs") — confirms this is the right axis to invest in.
- Tree-structured trace renderer with click-to-drill is the dominant
  UX (matches our Inspector flow).

**What they do badly / miss**:
- No first-class agent persona; users tag spans with custom
  attributes and build their own role views.
- Generic OTel status — no attempt at a richer taxonomy; if you want
  "stuck vs. unknown" you build it yourself.

**Relevance to us**: confirms that "agent persona / role" remains an
open differentiation surface in the observability space. Our
hardcoded 5-role canonical list (PM/Designer/Dev/QA/Reviewer) +
dynamic discovery via `list_agent_roles` is more opinionated than
any of the surveyed tools.

---

### 5. Latitude (industry survey) — lifecycle state as first-class differentiator

**URL**: <https://latitude.so/blog/ai-agent-observability-tools-2026-comparison>

Survey article comparing 12 observability platforms; key data point:

> Of 12 platforms compared, only Latitude has issue lifecycle tracking
> (active → in-progress → resolved → regressed) as a first-class
> concept; Braintrust and LangSmith offer partial clustering without
> lifecycle states.

**Relevance to us**: explicit lifecycle states are still a
differentiation gap in the wider market. Our 5-bucket taxonomy
(`active` / `stuck` / `done` / `failed` / `idle`) plus the
post-fix discipline of demoting heuristics to last-resort puts us
on the more-opinionated side of this market.

---

## Comparison table

| Capability | Phoenix | LangSmith | Langfuse | Braintrust | **agent-viz (post-fix)** |
|---|---|---|---|---|---|
| Explicit per-span status (success/fail) | ✅ OTel OK/ERROR/UNSET | ✅ running/success/error | ✅ DEBUG/DEFAULT/WARNING/ERROR | ✅ OTel OK/ERROR | ✅ done/failed/active/stuck/idle |
| First-class "in-flight" state | ❌ (UNSET overloaded) | ✅ `running` | ⚠️ via level | ❌ | ✅ `active` |
| Auto-aggregation of child status to parent | ❌ explicit by design | ⚠️ trace-level rollup only | ❌ | ❌ | ✅ done count chip + failed count chip |
| First-class agent role / persona | ❌ | ❌ (custom attributes) | ❌ (`type` is call-kind, not persona) | ❌ (RBAC = humans only) | ✅ canonical 5-role roster + dynamic via `list_agent_roles` |
| Multi-strategy join (hook / disk / fallback) | ❌ single OTel exporter | ❌ single SDK | ⚠️ auto+manual | ❌ single SDK | ✅ 3 layers + OTHER ceiling |
| Fail-soft on missing capture | ⚠️ stays UNSET | ❌ stays running forever | ⚠️ multi-tool gaps | ⚠️ untyped span | ✅ degrades through 5 layers, never crashes |
| Inferred-status heuristic (silence-based) | ❌ | ❌ | ❌ | ❌ | ⚠️ 60-s heuristic as last-resort tiebreaker |

---

## Our differentiation

1. **Persona-first roster.** No surveyed competitor renders a fixed
   `PM / DESIGNER / DEV / QA / REVIEWER` status board. They all leave
   role-mapping to user-defined attributes. Ours is opinionated
   because we own the harness — and dynamic via `list_agent_roles`
   so harnesses with extra roles get first-class cards instead of
   custom-attribute spelunking.

2. **Layered, fail-soft join.** Phoenix/LangSmith/Braintrust each
   have one capture path; if it misses, the data is gone or untyped.
   Our 5 layers (hook table → meta.json → roster match → OTHER →
   never-crash) mean a missing capture degrades through known
   states instead of falling off the UI.

3. **Heuristic demoted, not removed.** LangSmith's "stays running
   forever" failure mode is the same shape as our Bug 1, and they
   punt to user discipline. We keep the 60-s silence heuristic as
   an explicit last-resort bucket (`stuck`) instead of letting it
   dominate the default. The user sees both "explicitly returned
   failed" and "we have no idea — silence" as distinct states.

---

## Risk we are NOT differentiated on

- We do not invent a new status model — `done/failed/active/stuck/idle`
  is recognisably close to OTel's vocabulary plus LangSmith's
  `running`. That is intentional (familiarity beats novelty here).
- The `agentType ↔ role` join we do is cheap because we own both
  sides (harness + viewer). A pure third-party observability tool
  could not do this without intrusive instrumentation, so this
  advantage is structural and depends on us continuing to own the
  harness.

---

## Sources

- [Phoenix discussion #9635 — trace status not auto-aggregated](https://github.com/Arize-ai/phoenix/discussions/9635)
- [Phoenix PR #6814 — explicit child-error rationale](https://github.com/Arize-ai/phoenix/pull/6814)
- [LangSmith — agent observability primer](https://www.langchain.com/articles/agent-observability)
- [LangSmith sandbox tracing — `flush()` requirement for in-flight spans](https://support.langchain.com/articles/2533314105-how-to-trace-agent-activity-inside-a-langsmith-sandbox)
- [Langfuse — observation types & decorator-based auto-classification](https://langfuse.com/docs/observability/features/observation-types)
- [Langfuse #12987 — multi-tool observation display gaps](https://github.com/orgs/langfuse/discussions/12987)
- [Braintrust — tracing quickstart](https://www.braintrust.dev/docs/observability)
- [Braintrust — agent observability article (sub-agent handoffs)](https://www.braintrust.dev/articles/agent-observability-tracing-tool-calls-memory)
- [Latitude — 2026 observability comparison (lifecycle differentiation gap)](https://latitude.so/blog/ai-agent-observability-tools-2026-comparison)
- [OneUptime — OTel span status best practice (2026)](https://oneuptime.com/blog/post/2026-02-06-otel-span-status-correct-error-classification/view)
