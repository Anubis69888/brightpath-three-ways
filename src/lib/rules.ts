// Pure business rules shared by the server and the UI. Keep free of I/O.

export type SolveMode = "free" | "deep";
export type ToolKey = "chat_sim" | "tie_breaker" | "starter";

export interface CostSettings {
  cost_general: number;
  cost_deep: number;
  cost_toolkit: number;
  cost_revise: number;
}

export type ChargePlan =
  | { kind: "free" }
  | { kind: "credits"; credits: number; feature: string }
  | { kind: "needs_account"; reason: "guest_quota" | "paid_feature" };

/**
 * Decide how a request is paid for.
 * - Summary (free) mode uses the daily free quota first; when it's used up a member pays the
 *   general cost and a guest must sign in.
 * - Deep analysis, toolkits and revisions always cost credits and need an account.
 */
export function planCharge(input: {
  mode: SolveMode;
  tool?: ToolKey | null;
  revise?: boolean;
  signedIn: boolean;
  freeRemaining: number;
  costs: CostSettings;
}): ChargePlan {
  const { mode, tool, revise, signedIn, freeRemaining, costs } = input;
  if (tool) {
    return signedIn
      ? { kind: "credits", credits: costs.cost_toolkit, feature: tool }
      : { kind: "needs_account", reason: "paid_feature" };
  }
  if (revise) {
    return signedIn
      ? { kind: "credits", credits: costs.cost_revise, feature: "revise" }
      : { kind: "needs_account", reason: "paid_feature" };
  }
  if (mode === "deep") {
    return signedIn
      ? { kind: "credits", credits: costs.cost_deep, feature: "deep" }
      : { kind: "needs_account", reason: "paid_feature" };
  }
  if (freeRemaining > 0) return { kind: "free" };
  return signedIn
    ? { kind: "credits", credits: costs.cost_general, feature: "general" }
    : { kind: "needs_account", reason: "guest_quota" };
}

/** Flash sale price, rounded to whole baht. */
export function flashPrice(price: number, discountPercent: number | null | undefined): number {
  if (!discountPercent || discountPercent <= 0) return price;
  const pct = Math.min(discountPercent, 90);
  return Math.max(1, Math.round((price * (100 - pct)) / 100));
}

/** Baht-off codes never bring an order below ฿1. */
export function applyDiscount(price: number, discount: number): { discount: number; total: number } {
  const d = Math.max(0, Math.min(discount, price - 1));
  return { discount: d, total: price - d };
}

/** When a top-up lands, outstanding emergency credit is repaid first. */
export function settleTopUp(coins: number, borrowed: number): { repay: number; net: number } {
  const repay = Math.min(coins, Math.max(0, borrowed));
  return { repay, net: coins - repay };
}

export function isFlashActive(
  sale: { active: boolean; starts_at: string; ends_at: string } | null | undefined,
  now = new Date(),
): boolean {
  if (!sale || !sale.active) return false;
  return new Date(sale.starts_at) <= now && now < new Date(sale.ends_at);
}

export function bangkokDay(d = new Date()): string {
  const t = new Date(d.getTime() + 7 * 3600 * 1000);
  return t.toISOString().slice(0, 10);
}
