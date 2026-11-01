export interface IpoConfig {
  companyName: string;
  issuePriceInr: number; // e.g. ₹500
  lotSize: number; // e.g. 30 shares
  greyMarketPremiumGmpInr: number; // e.g. ₹180
  category?: "mainline" | "sme";
  retailSubscriptionTimes?: number; // e.g. 14.5x
}

export interface IpoListingReport {
  companyName: string;
  issuePriceInr: number;
  lotSize: number;
  lotInvestmentInr: number; // issuePrice * lotSize
  greyMarketPremiumGmpInr: number;
  expectedListingPriceInr: number; // issuePrice + GMP
  expectedListingGainPct: number; // (GMP / issuePrice) * 100
  expectedProfitPerLotInr: number; // GMP * lotSize
  allotmentProbabilityPct: number; // based on retail subscription
  verdict: "Strong Multibagger Listing" | "Healthy Listing Gains" | "Discount / Risk Warning";
}

/**
 * Calculates IPO Grey Market Premium (GMP), Listing Gains & Allotment Probability.
 */
export function calculateIpoListingGains(config: IpoConfig): IpoListingReport {
  const issuePrice = Math.max(1, config.issuePriceInr);
  const lot = Math.max(1, config.lotSize);
  const gmp = config.greyMarketPremiumGmpInr;

  const lotInvestment = issuePrice * lot;
  const listingPrice = Math.max(1, issuePrice + gmp);
  const gainPct = Number(((gmp / issuePrice) * 100).toFixed(1));
  const profitPerLot = Math.round(gmp * lot);

  const sub = Math.max(1, config.retailSubscriptionTimes || 1);
  // In Indian IPOs, retail allotment is lottery-based when oversubscribed: 1 / sub
  const probabilityPct = Number((Math.min(100, (1 / sub) * 100)).toFixed(1));

  let verdict: IpoListingReport["verdict"] = "Healthy Listing Gains";
  if (gainPct >= 40.0) {
    verdict = "Strong Multibagger Listing";
  } else if (gainPct < 0) {
    verdict = "Discount / Risk Warning";
  }

  return {
    companyName: config.companyName,
    issuePriceInr: issuePrice,
    lotSize: lot,
    lotInvestmentInr: lotInvestment,
    greyMarketPremiumGmpInr: gmp,
    expectedListingPriceInr: listingPrice,
    expectedListingGainPct: gainPct,
    expectedProfitPerLotInr: profitPerLot,
    allotmentProbabilityPct: probabilityPct,
    verdict,
  };
}

