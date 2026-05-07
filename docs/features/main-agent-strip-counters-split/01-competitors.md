# Competitors — main-agent-strip-counters-split

Five tools cover adjacent territory. None ship the wedge: **MAIN vs
SUB cost split inside a session-replay UI**. `pew` is the closest
prior-art for the math; `ccusage` is the dominant CLI; everyone else
either lives outside the session-viewer or aggregates by model rather
than by parent-vs-sub-agent.

## 1. pew (in-repo, primary reference for math)

- Repo: `/Users/mengxionghan/workspace/pew` (user's own project,
  battle-tested cost code).
- Token normalization
  (`packages/cli/src/parsers/claude.ts:30`):

  ```ts
  inputTokens       = input_tokens + cache_creation_input_tokens
  cachedInputTokens = cache_read_input_tokens
  outputTokens      = output_tokens
  ```

  Critically: `cache_creation` rolls into `inputTokens`,
  `cache_read` is its own bucket. This is the formula spec § AC2 ports.

- Cost calculation
  (`packages/web/src/lib/pricing.ts:211`):

  ```ts
  const cachedPrice    = pricing.cached ?? pricing.input * 0.1;
  const nonCachedInput = Math.max(0, inputTokens - cachedTokens);
  inputCost  = (nonCachedInput / 1_000_000) * pricing.input;
  outputCost = (outputTokens   / 1_000_000) * pricing.output;
  cachedCost = (cachedTokens   / 1_000_000) * cachedPrice;
  total      = inputCost + outputCost + cachedCost;
  ```

  AC3 ports this verbatim. AC16 uses pew fixtures as the parity
  oracle.

- Pricing table format (`pricing.ts:56–106`):
  exact-model map → prefix map → source default → hardcoded fallback.
  Cached price defaults to `input × 0.1` when not specified. Uses
  `claude-sonnet-4-20250514` / `claude-opus-4-20250514` style keys
  with prefix fallbacks (`claude-sonnet-4`, `claude-opus-4`,
  `claude-3.5-haiku`). AC4 mirrors this resolution order.

- `formatCost()` (`pricing.ts:238–244`): four-tier precision —
  `$0.00` / `$0.0042` / `$0.42` / `$1,234`. We adopt this verbatim.

- **Gap**: pew is a CLI + web aggregator across many sessions.
  No replay-canvas integration. No MAIN-vs-SUB split — pew aggregates
  by model and source, not by parent-vs-subagent. No active-duration
  metric.

## 2. ccusage (`ryoppippi/ccusage`, 13.7 k★)

- URL: <https://github.com/ryoppippi/ccusage>
- Site: <https://ccusage.com/>
- The dominant Claude Code cost CLI. Daily / weekly / monthly /
  session reports, USD costs, model breakdown, cache token
  separation, live monitoring TUI (v15+), MCP server.
- Pricing data fetched from a remote LiteLLM-style table (per the
  Deno security flags allowing `raw.githubusercontent.com`).
- **Sub-agent breakdown is a known missing feature**:
  [Issue #313 — "Tracking token usage in sub-tasks"](https://github.com/ryoppippi/ccusage/issues/313).
  Users explicitly request per-subagent reporting; ccusage rolls
  sub-task tokens into the parent session.
- **Gap**: CLI-only, lives outside the session viewer; no MAIN-vs-SUB;
  no active-duration; can't answer "which sub-agent invocation cost
  $215?" without leaving the app.

## 3. tokscale (`junhoyeo/tokscale`)

- URL: <https://github.com/junhoyeo/tokscale>
- Multi-agent token tracker (Claude Code, Codex, Cursor, Gemini,
  Kimi, OpenCode, AmpCode, Factory Droid). Native Rust TUI in v2.
  Six views: Overview, Models, Daily, Hourly, Stats, Agents.
  "Agents" here = clients (Claude Code vs Cursor), NOT
  parent-vs-sub-agent within a single session.
- Group-by strategies: `model`, `client+model`, `client+provider+model`.
  Real-time pricing via LiteLLM, tiered models, cache discounts.
- **Gap**: No parent-vs-sub split inside a session. No replay UI —
  it's a contributions-graph dashboard. No active-duration metric;
  granularity stops at hourly buckets.

## 4. cccost (`badlogic/cccost`)

- URL: <https://github.com/badlogic/cccost>
- Instruments Claude Code at runtime (intercepts requests) to track
  actual token usage / cost, exposes a statusline script.
- **Gap**: Statusline scope — single live number, not a per-tier
  breakdown. No replay; no historical view; no MAIN-vs-SUB split.

## 5. Anthropic Console pricing (canonical source)

- URL: <https://platform.claude.com/docs/en/about-claude/pricing>
- 2026 rates per 1 M tokens (per [EvoLink](https://evolink.ai/blog/claude-api-pricing-guide-2026),
  [MetaCTO](https://www.metacto.com/blogs/anthropic-api-pricing-a-full-breakdown-of-costs-and-integration),
  [DevTK](https://devtk.ai/en/blog/claude-api-pricing-guide-2026/)):

  | Model            | Input | Output | Cache hit (~10 %) |
  |------------------|------:|-------:|------------------:|
  | Opus 4.6 / 4.7   |  $5   |  $25   |  ≈$0.50           |
  | Sonnet 4.6       |  $3   |  $15   |  ≈$0.30           |
  | Haiku 4.5        |  $1   |  $5    |  ≈$0.10           |

  These are the AC4 values. Cache-write premium and batch discounts
  are out of scope for v1 of the pricing table.

## Capability comparison

Rows = capabilities; columns = competitors + agent-viz (after this ship).

| Capability                                   | pew | ccusage | tokscale | cccost | Console | **agent-viz (post-ship)** |
|----------------------------------------------|-----|---------|----------|--------|---------|---------------------------|
| Weighted token math (cache-aware)            | ✅  | ✅      | ✅       | ✅     | n/a     | ✅                        |
| `$X.XX` cost in USD                          | ✅  | ✅      | ✅       | ✅     | n/a     | ✅                        |
| Model-aware pricing table (Opus/Sonnet/Haiku)| ✅  | ✅      | ✅       | ✅     | ✅      | ✅                        |
| Lives **inside** a session-replay UI         | ❌  | ❌      | ❌       | ❌     | ❌      | ✅                        |
| **MAIN vs SUB split** within one session     | ❌  | ❌ [#313]| ❌      | ❌     | ❌      | ✅                        |
| Per-role drill (PM / Dev / QA …)             | ❌  | ❌      | ❌       | ❌     | ❌      | iter-2 (AC14)             |
| Active-duration vs wall-clock                | ❌  | ❌      | ❌       | ❌     | ❌      | ✅                        |
| acompact-snapshot exclusion                  | n/a | ❌      | n/a      | n/a    | n/a     | ✅                        |
| Real-time per-tick incremental update        | ❌ (batch) | ⚠️ live TUI | ⚠️ TUI | ✅ statusline | n/a | ✅                |
| Files-touched split (MAIN vs SUB)            | ❌  | ❌      | ❌       | ❌     | ❌      | ✅                        |

`✅` = supported · `⚠️` = partial · `❌` = not supported · `n/a` = not in scope for that tool

## Differentiation (3 sentences)

agent-viz is the only tool that surfaces **MAIN vs SUB-agent cost
split inside the session-replay viewer itself** — pew has the math
but no UI, ccusage has the UI but no parent-vs-sub split (acknowledged
as a missing feature in [ccusage#313]), and the rest aggregate by
model or client rather than by agent tier. Layered on that, **active
duration vs wall clock** answers a question none of these tools
attempt ("was the agent busy or paused?"), and **acompact-snapshot
exclusion** removes a ~22 % phantom inflation that all generic
parsers carry. The combination is "in-app, real-time, per-tier cost
attribution" — the only tool that lets a user asking *"which
sub-agent dispatch burned $215?"* get an answer without leaving the
session they're already looking at.

## References

- pew code: `/Users/mengxionghan/workspace/pew/packages/cli/src/parsers/claude.ts:30`,
  `/Users/mengxionghan/workspace/pew/packages/web/src/lib/pricing.ts:211`
- [ccusage repo](https://github.com/ryoppippi/ccusage) · [ccusage.com](https://ccusage.com/)
- [ccusage Issue #313 — sub-task tracking](https://github.com/ryoppippi/ccusage/issues/313)
- [tokscale repo](https://github.com/junhoyeo/tokscale)
- [cccost repo](https://github.com/badlogic/cccost)
- [Anthropic pricing docs](https://platform.claude.com/docs/en/about-claude/pricing)
- [EvoLink Claude pricing 2026](https://evolink.ai/blog/claude-api-pricing-guide-2026)
- [MetaCTO Claude pricing breakdown](https://www.metacto.com/blogs/anthropic-api-pricing-a-full-breakdown-of-costs-and-integration)
