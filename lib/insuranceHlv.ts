export interface HlvParameters {
  currentAge: number;
  retirementAge?: number; // default 60
  annualIncome: number;
  personalExpensePct?: number; // default 25% (living cost of the individual)
  totalOutstandingLiabilities: number; // home loan, car loan, etc.
  futureLifeGoalsAmount?: number; // children education, etc.
  currentLiquidAssets: number; // existing investments + cash
  existingLifeCover: number; // existing term insurance policies
}

export interface HlvReport {
  yearsToRetirement: number;
  incomeReplacementValue: number;
  grossCoverageRequired: number;
  netLifeCoverNeeded: number;
  existingCover: number;
  insuranceGap: number;
  isAdequatelyCovered: boolean;
  estimatedAnnualTermPremium: number; // typical ₹1 Cr cover costs ~₹10k-15k/yr
  protectionAdvice: string;
}

/**
 * Actuarial Human Life Value (HLV) calculation based on Income Replacement.
 */
export function calculateHumanLifeValue(params: HlvParameters): HlvReport {
  const currentAge = Math.max(18, params.currentAge);
  const retirementAge = params.retirementAge || 60;
  const yearsToRetirement = Math.max(1, retirementAge - currentAge);

  const personalExpenseRatio = (params.personalExpensePct || 25) / 100;
  const annualSurplusForFamily = Math.max(0, params.annualIncome * (1 - personalExpenseRatio));

  // Discounted income replacement using a conservative real discount rate (e.g. 2% post-inflation)
  const discountRate = 0.02;
  const presentValueMultiplier = (1 - Math.pow(1 + discountRate, -yearsToRetirement)) / discountRate;
  const incomeReplacementValue = Math.round(annualSurplusForFamily * presentValueMultiplier);

  const liabilities = Math.max(0, params.totalOutstandingLiabilities);
  const futureGoals = Math.max(0, params.futureLifeGoalsAmount || 2500000); // 25L for education by default
  const assets = Math.max(0, params.currentLiquidAssets);

  // Gross Cover = Income Replacement + Liabilities + Goals - Existing Liquid Assets
  const grossCoverageRequired = Math.max(0, incomeReplacementValue + liabilities + futureGoals - assets);
  const existingCover = Math.max(0, params.existingLifeCover);

  const insuranceGap = Math.max(0, grossCoverageRequired - existingCover);
  const isAdequatelyCovered = existingCover >= grossCoverageRequired;

  // Approximate pure term insurance cost: ~₹1,200 per ₹10 Lakhs of sum assured per year for healthy non-smoker under 35
  const estimatedAnnualTermPremium = Math.round((insuranceGap / 1000000) * 1200);

  let protectionAdvice = "Your family's financial future is fully shielded against mortality risk.";
  if (insuranceGap > 0) {
    protectionAdvice = `Your family faces an unprotected coverage gap of ₹${(insuranceGap / 10000000).toFixed(2)} Crore. A pure term policy can close this gap for ~₹${estimatedAnnualTermPremium.toLocaleString("en-IN")}/year.`;
  }

  return {
    yearsToRetirement,
    incomeReplacementValue,
    grossCoverageRequired,
    netLifeCoverNeeded: grossCoverageRequired,
    existingCover,
    insuranceGap,
    isAdequatelyCovered,
    estimatedAnnualTermPremium,
    protectionAdvice,
  };
}

