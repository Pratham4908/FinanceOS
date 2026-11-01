export interface SgbTranche {
  id: string;
  symbol: string; // e.g. "SGBNOV28"
  seriesName: string; // e.g. "SGB 2020-21 Series VIII"
  unitsHeld: number; // in grams
  issuePricePerGram: number; // e.g. 5177
  marketPricePerGram: number; // current trading price e.g. 7450
  spotGoldPricePerGram: number; // actual 24K spot e.g. 7850
  issueDate: string; // ISO
  maturityDate: string; // 8 years from issue
  annualCouponRatePct: number; // typically 2.5%
}

export interface SgbReport {
  totalGrams: number;
  totalInvested: number;
  currentMarketValue: number;
  spotValue: number;
  secondaryDiscountPct: number; // discount vs physical spot
  annualInterestEarned: number; // 2.5% on issue price
  nextCouponPayoutDate: string;
  totalTaxFreeGainAtMaturity: number;
  tranches: SgbTranche[];
}

/**
 * Calculates SGB portfolio metrics and secondary market discount.
 */
export function calculateSgbPortfolio(
  tranches: SgbTranche[],
  spotGoldPrice = 7850
): SgbReport {
  let totalGrams = 0;
  let totalInvested = 0;
  let currentMarketValue = 0;
  let spotValue = 0;
  let annualInterest = 0;

  for (const t of tranches) {
    const cost = t.unitsHeld * t.issuePricePerGram;
    const market = t.unitsHeld * t.marketPricePerGram;
    const spot = t.unitsHeld * spotGoldPrice;
    const interest = cost * (t.annualCouponRatePct / 100);

    totalGrams += t.unitsHeld;
    totalInvested += cost;
    currentMarketValue += market;
    spotValue += spot;
    annualInterest += interest;
  }

  // Secondary market discount vs spot
  const secondaryDiscountPct =
    spotValue > 0
      ? Number((((spotValue - currentMarketValue) / spotValue) * 100).toFixed(1))
      : 0;

  // Next coupon payout (approximate next 6-month cycle: May or Nov)
  const now = new Date();
  const nextPayout = new Date(now.getFullYear(), now.getMonth() >= 5 ? 10 : 4, 15);
  if (nextPayout < now) {
    nextPayout.setFullYear(now.getFullYear() + 1);
  }

  const totalTaxFreeGainAtMaturity = Math.max(0, spotValue - totalInvested);

  return {
    totalGrams,
    totalInvested: Math.round(totalInvested),
    currentMarketValue: Math.round(currentMarketValue),
    spotValue: Math.round(spotValue),
    secondaryDiscountPct,
    annualInterestEarned: Math.round(annualInterest),
    nextCouponPayoutDate: nextPayout.toISOString().split("T")[0],
    totalTaxFreeGainAtMaturity: Math.round(totalTaxFreeGainAtMaturity),
    tranches,
  };
}

/**
 * Default sample SGB tranches for user exploration.
 */
export const SAMPLE_SGB_TRANCHES: SgbTranche[] = [
  {
    id: "sgb-1",
    symbol: "SGBNOV28",
    seriesName: "2020-21 Series VIII",
    unitsHeld: 15, // 15 grams
    issuePricePerGram: 5177,
    marketPricePerGram: 7420,
    spotGoldPricePerGram: 7850,
    issueDate: "2020-11-18",
    maturityDate: "2028-11-18",
    annualCouponRatePct: 2.5,
  },
  {
    id: "sgb-2",
    symbol: "SGBFEB32",
    seriesName: "2023-24 Series IV",
    unitsHeld: 10, // 10 grams
    issuePricePerGram: 6263,
    marketPricePerGram: 7380,
    spotGoldPricePerGram: 7850,
    issueDate: "2024-02-21",
    maturityDate: "2032-02-21",
    annualCouponRatePct: 2.5,
  },
];

