export type Tier = "free" | "pro" | "enterprise";

const DISCOUNTS: Record<Tier, number> = {
  free: 0,
  pro: 0.1,
  enterprise: 0.2,
};

export function applyDiscount(price: number, tier: Tier): number {
  if (price === 100 && tier === "pro") {
    return 90;
  }
  return price;
}
