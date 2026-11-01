export type BullionType = "24k_gold" | "22k_gold" | "999_silver";

export interface BullionSpotPrices {
  gold24kPerGram: number; // e.g. 7850
  gold22kPerGram: number; // e.g. 7215
  silverPerGram: number;  // e.g. 96
}

export const CURRENT_SPOT_PRICES: BullionSpotPrices = {
  gold24kPerGram: 7850,
  gold22kPerGram: 7215,
  silverPerGram: 96,
};

export interface BullionHoldingItem {
  id: string;
  name: string;
  type: BullionType;
  weightGrams: number;
  averageBuyPricePerGram: number;
  dateAcquired: string;
  vaultLocation: string; // e.g. "Safe Locker #4", "Digital Gold MMTC-PAMP"
}

export interface BullionPortfolioSummary {
  totalGoldGrams: number;
  totalSilverGrams: number;
  totalCurrentValue: number;
  totalInvestedCost: number;
  totalProfitLoss: number;
  pnlPercentage: number;
  goldTargetGrams: number;
  goldTargetProgressPercent: number;
  holdings: Array<BullionHoldingItem & { currentValue: number; pnl: number }>;
}

export const DEFAULT_BULLION_HOLDINGS: BullionHoldingItem[] = [
  {
    id: "b-1",
    name: "MMTC-PAMP 24K Sovereign Bar",
    type: "24k_gold",
    weightGrams: 10,
    averageBuyPricePerGram: 6250,
    dateAcquired: "2024-03-15",
    vaultLocation: "Digital Vault (MMTC-PAMP)",
  },
  {
    id: "b-2",
    name: "Sovereign Gold Bond (SGB 2028)",
    type: "24k_gold",
    weightGrams: 15,
    averageBuyPricePerGram: 5800,
    dateAcquired: "2023-11-20",
    vaultLocation: "RBI SGB Demat",
  },
  {
    id: "b-3",
    name: "22K Hallmark Heritage Coin",
    type: "22k_gold",
    weightGrams: 8,
    averageBuyPricePerGram: 6100,
    dateAcquired: "2024-01-10",
    vaultLocation: "HDFC Bank Safe Locker",
  },
  {
    id: "b-4",
    name: "1kg Silver Bullion Bar 999",
    type: "999_silver",
    weightGrams: 500,
    averageBuyPricePerGram: 74,
    dateAcquired: "2024-05-12",
    vaultLocation: "Home Fortress Safe",
  },
];

export function computeBullionPortfolio(
  holdings: BullionHoldingItem[] = DEFAULT_BULLION_HOLDINGS,
  spotPrices: BullionSpotPrices = CURRENT_SPOT_PRICES,
  goldTargetGrams: number = 50
): BullionPortfolioSummary {
  let totalGoldGrams = 0;
  let totalSilverGrams = 0;
  let totalCurrentValue = 0;
  let totalInvestedCost = 0;

  const enriched = holdings.map((h) => {
    let spot = spotPrices.gold24kPerGram;
    if (h.type === "22k_gold") spot = spotPrices.gold22kPerGram;
    else if (h.type === "999_silver") spot = spotPrices.silverPerGram;

    if (h.type === "24k_gold" || h.type === "22k_gold") {
      totalGoldGrams += h.weightGrams;
    } else {
      totalSilverGrams += h.weightGrams;
    }

    const currentValue = Math.round(h.weightGrams * spot);
    const invested = Math.round(h.weightGrams * h.averageBuyPricePerGram);
    const pnl = currentValue - invested;

    totalCurrentValue += currentValue;
    totalInvestedCost += invested;

    return {
      ...h,
      currentValue,
      pnl,
    };
  });

  const totalProfitLoss = totalCurrentValue - totalInvestedCost;
  const pnlPercentage =
    totalInvestedCost > 0
      ? Math.round((totalProfitLoss / totalInvestedCost) * 1000) / 10
      : 0;

  const goldTargetProgressPercent = Math.min(
    100,
    Math.round((totalGoldGrams / goldTargetGrams) * 100)
  );

  return {
    totalGoldGrams,
    totalSilverGrams,
    totalCurrentValue,
    totalInvestedCost,
    totalProfitLoss,
    pnlPercentage,
    goldTargetGrams,
    goldTargetProgressPercent,
    holdings: enriched,
  };
}

