export interface SgbTranche {
  seriesName: string; // e.g. "2017-18 Series III"
  issueDate: string; // e.g. "2017-10-16"
  issuePricePerGramInr: number; // e.g. ₹2,956
  currentIbjaRatePerGramInr: number; // e.g. ₹7,850
  gramsHeld: number; // e.g. 50 grams
}

export interface SgbRbiRedemptionReport {
  seriesName: string;
  yearsSinceIssue: number;
  isEligibleForRbiPrematureRedemption: boolean; // >= 5 years from issue date
  redemptionPricePerGramInr: number; // 100% IBJA gold rate with zero discount
  totalRedemptionProceedsInr: number;
  totalIssueCostInr: number;
  totalCapitalGainsInr: number;
  taxLiabilityUnderSection47viicInr: number; // ₹0 (100% Tax Free!)
  secondaryExchangeDiscountLossAvoidedInr: number; // saves typical 3-5% exchange discount
  nextRedemptionWindowText: string;
}

/**
 * Calculates Premature RBI Redemption Windows (5th, 6th, and 7th Year) for Sovereign Gold Bonds.
 * Redemptions exercised directly via RBI window are 100% exempt from capital gains tax
 * under Section 47(viic) of the Income Tax Act!
 */
export function evaluateSgbRbiRedemption(
  tranche: SgbTranche,
  currentDateStr = "2026-11-01"
): SgbRbiRedemptionReport {
  const issueDate = new Date(tranche.issueDate);
  const curDate = new Date(currentDateStr);
  const diffTime = curDate.getTime() - issueDate.getTime();
  const diffDays = diffTime / (1000 * 3600 * 24);
  const years = Number((diffDays / 365.25).toFixed(1));

  const grams = Math.max(1, tranche.gramsHeld);
  const issuePrice = Math.max(1, tranche.issuePricePerGramInr);
  const ibjaRate = Math.max(1, tranche.currentIbjaRatePerGramInr);

  const isEligible = years >= 5.0;

  const totalCost = issuePrice * grams;
  const totalProceeds = ibjaRate * grams;
  const capitalGains = Math.max(0, totalProceeds - totalCost);

  // On secondary exchanges (NSE/BSE), SGBs typically trade at a 3.5% discount to spot gold
  const exchangeDiscountLoss = Math.round(totalProceeds * 0.035);

  let nextWindow = "";
  if (years >= 8.0) {
    nextWindow = "Tranche has reached full 8-year final sovereign maturity.";
  } else if (isEligible) {
    nextWindow = "Eligible now on upcoming semi-annual interest payment date.";
  } else {
    const yearsRemaining = (5.0 - years).toFixed(1);
    nextWindow = `Premature RBI window opens in ${yearsRemaining} years (on 5th anniversary coupon date).`;
  }

  return {
    seriesName: tranche.seriesName,
    yearsSinceIssue: years,
    isEligibleForRbiPrematureRedemption: isEligible,
    redemptionPricePerGramInr: ibjaRate,
    totalRedemptionProceedsInr: totalProceeds,
    totalIssueCostInr: totalCost,
    totalCapitalGainsInr: capitalGains,
    taxLiabilityUnderSection47viicInr: 0, // completely exempt
    secondaryExchangeDiscountLossAvoidedInr: exchangeDiscountLoss,
    nextRedemptionWindowText: nextWindow,
  };
}

