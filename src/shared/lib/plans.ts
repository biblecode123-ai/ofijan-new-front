/**
 * Plan-purchase helpers.
 *
 * The free tier is the default account state for non-premium users — it is
 * not something users pay for, so every payment surface filters it out.
 * Keeping the rule in one place prevents the paid/free split from drifting
 * between the popup, plan selection, upgrade modal, and pricing page.
 */

/** True when a plan is actually purchasable (has a price above zero). */
export function isPaidPlan(plan: { price?: string | number | null }): boolean {
  return Number(plan?.price) > 0;
}
