/**
 * Pricing — model-aware Anthropic cost lookup + estimate.
 *
 * Ported from pew (`/Users/mengxionghan/workspace/pew/packages/web/src/lib/pricing.ts`).
 * The math is intentionally identical so AC16 parity holds; pew is the
 * battle-tested oracle. The pricing TABLE values come from spec AC4
 * (Anthropic 4.x: Opus $5/$25, Sonnet $3/$15, Haiku $1/$5) and so deliberately
 * differ from pew's older 3.x-era Opus entry ($15/$75).
 *
 * Resolution order (AC4):
 *   exact model id → prefix match → source default → null
 *
 * Returning `null` (not a fallback price) when both the exact id and
 * source default miss is what the strip uses to decide whether to render
 * `—` (em-dash) instead of `$0.00` — see AC4 ("Unknown model renders cost
 * as `—` (em-dash), never `$0`").
 *
 * Q-DEV-1: this lives next to the other replay selectors. `insights-usage`
 * (v0.6) will reuse it; if it grows a second consumer outside `replay/`
 * we can promote to `src/lib/pricing.ts` then. Keeping it co-located now
 * avoids a speculative move.
 */

export interface ModelPricing {
  /** USD per 1M input tokens. */
  input: number;
  /** USD per 1M output tokens. */
  output: number;
  /** USD per 1M cached input tokens. Defaults to input × 0.1 in estimateCost. */
  cached?: number;
}

/** Exact model id → pricing. AC4 spec values. */
export const MODEL_PRICES: Record<string, ModelPricing> = {
  // Anthropic 4.x family. Concrete release ids will be added here as
  // they appear in real session jsonls; the prefix table below catches
  // unseen point-releases without a code change.
};

/** Prefix-match table. First match wins; longer/more specific prefixes
 * MUST come before shorter ones. */
export const PREFIX_PRICES: Array<{ prefix: string; pricing: ModelPricing }> = [
  // Anthropic 4.x — AC4
  { prefix: 'claude-opus-4', pricing: { input: 5, output: 25, cached: 0.5 } },
  { prefix: 'claude-sonnet-4', pricing: { input: 3, output: 15, cached: 0.3 } },
  { prefix: 'claude-haiku-4', pricing: { input: 1, output: 5, cached: 0.1 } },
];

/** Per-source fallback when exact + prefix miss. AC4: claude-code default
 *  is the Sonnet recipe ("$3 / $15 / $0.30"). */
export const SOURCE_DEFAULTS: Record<string, ModelPricing> = {
  'claude-code': { input: 3, output: 15, cached: 0.3 },
};

/**
 * Look up pricing for a model id. Returns `null` when the model is
 * unknown AND no source default matches — callers (cost strip) render
 * `—` (em-dash) in that case per AC4.
 */
export function lookupPricing(
  model: string | undefined,
  source: string | undefined,
): ModelPricing | null {
  if (model) {
    const exact = MODEL_PRICES[model];
    if (exact) return exact;
    for (const p of PREFIX_PRICES) {
      if (model.startsWith(p.prefix)) return p.pricing;
    }
  }
  if (source) {
    const def = SOURCE_DEFAULTS[source];
    if (def) return def;
  }
  return null;
}

export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  cachedCost: number;
  totalCost: number;
}

/**
 * Pew's `estimateCost` formula, verbatim (AC3, AC16 parity oracle).
 *
 *   nonCachedInput = max(0, inputTokens − cachedTokens)
 *   inputCost  = nonCachedInput / 1M × pricing.input
 *   outputCost = outputTokens   / 1M × pricing.output
 *   cachedCost = cachedTokens   / 1M × (pricing.cached ?? pricing.input × 0.1)
 *   total      = inputCost + outputCost + cachedCost
 */
export function estimateCost(
  inputTokens: number,
  outputTokens: number,
  cachedTokens: number,
  pricing: ModelPricing,
): CostBreakdown {
  const M = 1_000_000;
  const cachedPrice = pricing.cached ?? pricing.input * 0.1;
  const nonCachedInput = Math.max(0, inputTokens - cachedTokens);
  const inputCost = (nonCachedInput / M) * pricing.input;
  const outputCost = (outputTokens / M) * pricing.output;
  const cachedCost = (cachedTokens / M) * cachedPrice;
  return {
    inputCost,
    outputCost,
    cachedCost,
    totalCost: inputCost + outputCost + cachedCost,
  };
}

/**
 * Pew's `formatCost` tiered precision (AC3):
 *   $0.00 (exact zero) · $0.0042 (< $0.01) · $0.42 / $42.18 (< $100) ·
 *   $1,234 (≥ $100, no decimals, thousands group).
 */
export function formatCost(cost: number): string {
  if (!Number.isFinite(cost) || cost === 0) return '$0.00';
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  if (cost < 100) return `$${cost.toFixed(2)}`;
  return `$${cost.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}
