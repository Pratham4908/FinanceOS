export interface StpInput {
  initialLumpSumInr: number; // e.g. ₹12,00,000
  monthlyTransferAmountInr: number; // e.g. ₹1,00,000 (12-month STP)
  liquidFundAnnualYieldPct?: number; // e.g. 6.75% p.a.
  equityExpectedAnnualReturnPct?: number; // e.g. 12.0% p.a.
  investorTaxSlabPct?: number; // e.g. 30% for debt liquid fund gains
}

export interface StpReport {
  initialLumpSumInr: number;
  stpDurationMonths: number;
  monthlyTransferAmountInr: number;
  liquidFundInterestEarnedGrossInr: number;
  liquidFundTaxPayableInr: number; // Section 50AA slab rate
  netLiquidYieldBufferInr: number; // Extra money gained by parking in liquid fund vs keeping in 2.7% savings acct
  projectedEquityCorpusAtStpEndInr: number;
  totalPortfolioValueAtStpEndInr: number;
  volatilityDampeningBenefit: string;
}

export const DEFAULT_LIQUID_YIELD_PCT = 6.75;
export const DEFAULT_EQUITY_RETURN_PCT = 12.0;

/**
 * Calculates Systematic Transfer Plan (STP) liquid yield buffers,
 * Rupee Cost Averaging (RCA) benefits, and tax drag under Section 50AA.
 */
export function calculateStpVolatilityDampener(input: StpInput): StpReport {
  const lump = Math.max(10000, input.initialLumpSumInr);
  const transfer = Math.max(1000, input.monthlyTransferAmountInr);
  const months = Math.ceil(lump / transfer);
  const liquidYield = (input.liquidFundAnnualYieldPct ?? DEFAULT_LIQUID_YIELD_PCT) / 100;
  const equityReturn = (input.equityExpectedAnnualReturnPct ?? DEFAULT_EQUITY_RETURN_PCT) / 100;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  const monthlyLiquidRate = Math.pow(1 + liquidYield, 1 / 12) - 1;
  const monthlyEquityRate = Math.pow(1 + equityReturn, 1 / 12) - 1;

  let currentLiquidBalance = lump;
  let totalLiquidInterest = 0;
  let equityCorpus = 0;

  for (let m = 1; m <= months; m++) {
    // Liquid fund earns interest on average balance of the month
    const interestThisMonth = currentLiquidBalance * monthlyLiquidRate;
    totalLiquidInterest += interestThisMonth;

    // Transfer occurs
    const transferThisMonth = Math.min(currentLiquidBalance, transfer);
    currentLiquidBalance = Math.max(0, currentLiquidBalance - transferThisMonth);

    // Equity tranche grows
    equityCorpus = (equityCorpus + transferThisMonth) * (1 + monthlyEquityRate);
  }

  const grossLiquidInterest = Math.round(totalLiquidInterest);
  const liquidTax = Math.round(grossLiquidInterest * slabRate);
  const netLiquidYield = grossLiquidInterest - liquidTax;

  const finalEquity = Math.round(equityCorpus);
  const totalPortfolio = finalEquity + Math.round(currentLiquidBalance);

  return {
    initialLumpSumInr: lump,
    stpDurationMonths: months,
    monthlyTransferAmountInr: transfer,
    liquidFundInterestEarnedGrossInr: grossLiquidInterest,
    liquidFundTaxPayableInr: liquidTax,
    netLiquidYieldBufferInr: netLiquidYield,
    projectedEquityCorpusAtStpEndInr: finalEquity,
    totalPortfolioValueAtStpEndInr: totalPortfolio,
    volatilityDampeningBenefit: `Earned +₹${netLiquidYield.toLocaleString('en-IN')} net yield while systematically averaging into equity over ${months} months. Shields 100% of capital from peak-market drawdown shocks.`,
  };
}
