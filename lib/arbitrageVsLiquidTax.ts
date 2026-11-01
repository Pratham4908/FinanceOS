export interface ArbitrageVsLiquidInput {
  investmentAmountInr: number; // e.g. ₹20,00,000
  holdingPeriodMonths: number; // e.g. 14 months (LTCG) or 6 months (STCG)
  arbitrageFundGrossAnnualYieldPct?: number; // e.g. 7.20%
  liquidFundGrossAnnualYieldPct?: number; // e.g. 6.85%
  investorTaxSlabPct?: number; // e.g. 30% (effective 31.2% with cess)
}

export interface ArbitrageVsLiquidReport {
  investmentAmountInr: number;
  holdingPeriodMonths: number;
  isLongTermHolding: boolean; // > 12 months
  liquidFundGrossGainInr: number;
  liquidFundTaxDragInr: number; // Section 50AA slab rate
  liquidFundNetPostTaxInr: number;
  liquidFundEffectiveAnnualYieldPct: number;
  arbitrageFundGrossGainInr: number;
  arbitrageFundTaxDragInr: number; // 12.5% LTCG or 20% STCG
  arbitrageFundNetPostTaxInr: number;
  arbitrageFundEffectiveAnnualYieldPct: number;
  netPostTaxAlphaInr: number; // Arbitrage post-tax gain - Liquid post-tax gain
  postTaxYieldSpreadBps: number; // Basis points higher return
  strategicAdvisory: string;
}

export const ARBITRAGE_LTCG_RATE_PCT = 12.5;
export const ARBITRAGE_STCG_RATE_PCT = 20.0;

/**
 * Compares Arbitrage Mutual Funds vs Debt Liquid Funds post-Budget 2024,
 * modeling equity taxation status (12.5% LTCG / 20% STCG) vs Section 50AA slab rate drag.
 */
export function calculateArbitrageVsLiquidTax(input: ArbitrageVsLiquidInput): ArbitrageVsLiquidReport {
  const principal = Math.max(10000, input.investmentAmountInr);
  const months = Math.max(1, input.holdingPeriodMonths);
  const years = months / 12;
  const isLtcg = months > 12;

  const arbGrossYield = (input.arbitrageFundGrossAnnualYieldPct ?? 7.20) / 100;
  const liquidGrossYield = (input.liquidFundGrossAnnualYieldPct ?? 6.85) / 100;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  // Gross gains
  const liquidGrossGain = Math.round(principal * (Math.pow(1 + liquidGrossYield, years) - 1));
  const arbGrossGain = Math.round(principal * (Math.pow(1 + arbGrossYield, years) - 1));

  // Liquid fund tax: 100% slab rate under Section 50AA
  const liquidTax = Math.round(liquidGrossGain * slabRate);
  const liquidNetGain = liquidGrossGain - liquidTax;
  const liquidPostTaxYieldPct = Number((((liquidNetGain / principal) / years) * 100).toFixed(2));

  // Arbitrage fund tax: 12.5% LTCG (holding > 12m) or 20% STCG (holding <= 12m)
  const arbTaxRate = (isLtcg ? ARBITRAGE_LTCG_RATE_PCT : ARBITRAGE_STCG_RATE_PCT) / 100;
  const arbTax = Math.round(arbGrossGain * arbTaxRate * 1.04);
  const arbNetGain = arbGrossGain - arbTax;
  const arbPostTaxYieldPct = Number((((arbNetGain / principal) / years) * 100).toFixed(2));

  const alphaInr = arbNetGain - liquidNetGain;
  const spreadBps = Math.round((arbPostTaxYieldPct - liquidPostTaxYieldPct) * 100);

  return {
    investmentAmountInr: principal,
    holdingPeriodMonths: months,
    isLongTermHolding: isLtcg,
    liquidFundGrossGainInr: liquidGrossGain,
    liquidFundTaxDragInr: liquidTax,
    liquidFundNetPostTaxInr: liquidNetGain,
    liquidFundEffectiveAnnualYieldPct: liquidPostTaxYieldPct,
    arbitrageFundGrossGainInr: arbGrossGain,
    arbitrageFundTaxDragInr: arbTax,
    arbitrageFundNetPostTaxInr: arbNetGain,
    arbitrageFundEffectiveAnnualYieldPct: arbPostTaxYieldPct,
    netPostTaxAlphaInr: alphaInr,
    postTaxYieldSpreadBps: spreadBps,
    strategicAdvisory: `ARBITRAGE ADVANTAGE: Arbitrage Fund generates +₹${alphaInr.toLocaleString('en-IN')} extra post-tax wealth (+${spreadBps} bps alpha) vs Liquid Fund. Equity taxation (${isLtcg ? '12.5% LTCG' : '20% STCG'}) eliminates Section 50AA 31.2% slab drag.`,
  };
}
