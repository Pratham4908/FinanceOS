export interface ReitProfile {
  id: string;
  name: string;
  assetType: "Grade-A IT & Tech Parks" | "Premium Retail Malls" | "Commercial Office Parks";
  currentUnitCostInr: number;
  distributionYieldPct: number; // e.g. 7.2%
  quarterlyPayout: boolean;
}

export const POPULAR_INDIAN_REITS: ReitProfile[] = [
  {
    id: "nexus",
    name: "Nexus Select Trust",
    assetType: "Premium Retail Malls",
    currentUnitCostInr: 138,
    distributionYieldPct: 7.8,
    quarterlyPayout: true,
  },
  {
    id: "embassy",
    name: "Embassy Office Parks REIT",
    assetType: "Grade-A IT & Tech Parks",
    currentUnitCostInr: 395,
    distributionYieldPct: 7.2,
    quarterlyPayout: true,
  },
  {
    id: "mindspace",
    name: "Mindspace Business Parks REIT",
    assetType: "Commercial Office Parks",
    currentUnitCostInr: 345,
    distributionYieldPct: 6.8,
    quarterlyPayout: true,
  },
  {
    id: "brookfield",
    name: "Brookfield India Real Estate Trust",
    assetType: "Commercial Office Parks",
    currentUnitCostInr: 260,
    distributionYieldPct: 7.5,
    quarterlyPayout: true,
  },
];

export interface ReitComparisonReport {
  capitalAmountInr: number;
  tenureYears: number;
  reitPortfolio: {
    blendedYieldPct: number;
    annualCashDistributionInr: number;
    quarterlyPayoutInr: number;
    totalCashReceivedOverTenureInr: number;
    estimatedCapitalAppreciationInr: number; // ~4% NAV growth
    projectedTotalValueInr: number;
    liquidityTimeframe: string; // "Instant (T+1 on NSE/BSE)"
    transactionFrictionPct: number; // ~0.1% brokerage
  };
  physicalProperty: {
    estimatedGrossYieldPct: number; // ~2.8%
    netYieldAfterTaxAndMaintPct: number; // ~2.1%
    annualNetRentalIncomeInr: number;
    totalRentReceivedOverTenureInr: number;
    stampDutyAndRegistrationLostInr: number; // ~6% lost upfront
    projectedTotalValueInr: number;
    liquidityTimeframe: string; // "3 to 12 months"
    transactionFrictionPct: number; // ~7% stamp duty + brokerage
  };
  reitCashFlowAdvantageInr: number; // REIT cash - Physical rent
  verdict: string;
}

/**
 * Simulates Indian Commercial REITs vs Illiquid Physical Property Investment.
 */
export function compareReitVsPhysicalProperty(
  capitalAmount: number,
  years = 5
): ReitComparisonReport {
  const capital = Math.max(50000, capitalAmount);
  const tenure = Math.max(1, years);

  // Blended REIT distribution yield across Grade-A trusts (~7.3%)
  const reitYield = 7.3 / 100;
  const reitAnnualDistribution = Math.round(capital * reitYield);
  const reitQuarterly = Math.round(reitAnnualDistribution / 4);
  const reitTotalCash = reitAnnualDistribution * tenure;
  // Conservative 4% p.a. NAV capital appreciation on underlying Grade-A assets
  const reitEndingCapital = Math.round(capital * Math.pow(1 + 0.04, tenure));
  const reitCapitalGain = reitEndingCapital - capital;
  const reitTotalValue = reitEndingCapital + reitTotalCash;

  // Physical Property reality:
  // ~6% lost immediately on stamp duty, registration & legal fees
  const upfrontStampDuty = Math.round(capital * 0.06);
  const actualPropertyBase = capital - upfrontStampDuty;
  const physicalNetYield = 0.022; // 2.2% net yield typical in Bangalore/Mumbai/Delhi NCR
  const physicalAnnualRent = Math.round(actualPropertyBase * physicalNetYield);
  const physicalTotalRent = physicalAnnualRent * tenure;
  // 5% p.a. capital appreciation on property
  const physicalEndingValue = Math.round(actualPropertyBase * Math.pow(1 + 0.05, tenure));
  const physicalTotalValue = physicalEndingValue + physicalTotalRent;

  const cashFlowAdvantage = Math.max(0, reitTotalCash - physicalTotalRent);

  const verdict =
    reitTotalCash > physicalTotalRent * 2
      ? `💎 REIT Arbitrage: Delivers ₹${cashFlowAdvantage.toLocaleString("en-IN")} more direct cash dividends with zero stamp duty loss and instant NSE/BSE liquidity.`
      : "REITs provide superior regular quarterly cash flow.";

  return {
    capitalAmountInr: capital,
    tenureYears: tenure,
    reitPortfolio: {
      blendedYieldPct: 7.3,
      annualCashDistributionInr: reitAnnualDistribution,
      quarterlyPayoutInr: reitQuarterly,
      totalCashReceivedOverTenureInr: reitTotalCash,
      estimatedCapitalAppreciationInr: reitCapitalGain,
      projectedTotalValueInr: reitTotalValue,
      liquidityTimeframe: "Instant (T+1 on NSE/BSE)",
      transactionFrictionPct: 0.1,
    },
    physicalProperty: {
      estimatedGrossYieldPct: 2.8,
      netYieldAfterTaxAndMaintPct: 2.2,
      annualNetRentalIncomeInr: physicalAnnualRent,
      totalRentReceivedOverTenureInr: physicalTotalRent,
      stampDutyAndRegistrationLostInr: upfrontStampDuty,
      projectedTotalValueInr: physicalTotalValue,
      liquidityTimeframe: "3 to 12 months",
      transactionFrictionPct: 7.0,
    },
    reitCashFlowAdvantageInr: cashFlowAdvantage,
    verdict,
  };
}
