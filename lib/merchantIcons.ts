export type MerchantIconName =
  | "fast-food-outline"
  | "bag-handle-outline"
  | "car-outline"
  | "play-circle-outline"
  | "flash-outline"
  | "cash-outline"
  | "trending-up-outline"
  | "swap-horizontal-outline"
  | "receipt-outline";

/**
 * Resolves a consistent Ionicons glyph name for transactions across Home and Activity views.
 */
export function getMerchantIcon(merchantName?: string, category?: string): MerchantIconName {
  const m = (merchantName || "").toLowerCase();
  const c = (category || "").toLowerCase();

  if (m.includes("swiggy") || m.includes("zomato") || c === "food" || c === "food & dining") {
    return "fast-food-outline";
  }
  if (m.includes("amazon") || m.includes("flipkart") || c === "shopping") {
    return "bag-handle-outline";
  }
  if (m.includes("uber") || m.includes("ola") || c === "transport" || c === "transportation") {
    return "car-outline";
  }
  if (m.includes("netflix") || m.includes("spotify") || c === "entertainment" || c === "subscriptions") {
    return "play-circle-outline";
  }
  if (m.includes("electricity") || m.includes("power") || c === "bills" || c === "bills & utilities") {
    return "flash-outline";
  }
  if (c === "salary" || m.includes("salary")) {
    return "cash-outline";
  }
  if (c === "investments" || m.includes("sip")) {
    return "trending-up-outline";
  }
  if (c === "transfer" || c === "savings sweep") {
    return "swap-horizontal-outline";
  }
  return "receipt-outline";
}
