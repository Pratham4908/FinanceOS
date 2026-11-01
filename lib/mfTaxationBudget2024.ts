export type MfCategoryType =
  | 'EQUITY_ORIENTED_OVER_65_PCT'
  | 'SPECIFIED_DEBT_SEC_50AA'
  | 'HYBRID_MULTI_ASSET_35_TO_65_PCT';

export interface MfTaxationInput {
  mfCategory: MfCategoryType;
  purchaseValueInr: number;
  redemptionValueInr: number;
  holdingPeriodMonths: number;
  alreadyUtilizedLtcgExemptionInr?: number; // Up to ₹1,25,000 under Sec 112A
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface MfTaxationReport {
  grossCapitalGainInr: number;
  isLongTermCapitalGain: boolean;
  applicableTaxSection: string;
  statutoryTaxRatePct: number;
  eligibleExemptionSection112AInr: number; // Up to ₹1.25L for equity LTCG
  taxableCapitalGainInr: number;
  netTaxPayableInr: number;
  netPostTaxRedemptionProceedsInr: number;
  effectiveTaxDragPct: number;
  statutoryAdvisory: string;
}

export const BUDGET_2024_EQUITY_LTCG_EXEMPTION_INR = 125000;
export const BUDGET_2024_EQUITY_STCG_RATE_PCT = 20.0;
export const BUDGET_2024_EQUITY_LTCG_RATE_PCT = 12.5;
export const BUDGET_2024_HYBRID_LTCG_RATE_PCT = 12.5;

/**
 * Calculates Mutual Fund capital gains tax under the revised Finance Act 2024 framework,
 * including 20% equity STCG, 12.5% equity LTCG with ₹1.25L exemption, and Section 50AA debt rules.
 */
export function calculateMfTaxationBudget2024(input: MfTaxationInput): MfTaxationReport {
  const buy = Math.max(0, input.purchaseValueInr);
  const sell = Math.max(0, input.redemptionValueInr);
  const gain = Math.max(0, sell - buy);
  const months = Math.max(0, input.holdingPeriodMonths);
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;
  const utilizedExemption = Math.min(
    BUDGET_2024_EQUITY_LTCG_EXEMPTION_INR,
    Math.max(0, input.alreadyUtilizedLtcgExemptionInr ?? 0)
  );

  // 1. Specified Debt Mutual Funds (> 65% debt) under Section 50AA
  if (input.mfCategory === 'SPECIFIED_DEBT_SEC_50AA') {
    const tax = Math.round(gain * slabRate);
    return {
      grossCapitalGainInr: gain,
      isLongTermCapitalGain: false, // Deemed STCG under 50AA
      applicableTaxSection: 'Section 50AA (Deemed STCG at Slab Rate)',
      statutoryTaxRatePct: (input.investorTaxSlabPct ?? 30) * 1.04,
      eligibleExemptionSection112AInr: 0,
      taxableCapitalGainInr: gain,
      netTaxPayableInr: tax,
      netPostTaxRedemptionProceedsInr: sell - tax,
      effectiveTaxDragPct: gain > 0 ? Number(((tax / gain) * 100).toFixed(2)) : 0,
      statutoryAdvisory: `Section 50AA applies: 100% of gain (₹${gain.toLocaleString('en-IN')}) is deemed Short-Term and taxed at slab rates regardless of holding period. Consider Arbitrage Funds (12.5% LTCG) for tax efficiency.`,
    };
  }

  // 2. Equity-oriented Mutual Funds (> 65% equity)
  if (input.mfCategory === 'EQUITY_ORIENTED_OVER_65_PCT') {
    const isLtcg = months > 12;
    if (isLtcg) {
      const remainingExemption = Math.max(0, BUDGET_2024_EQUITY_LTCG_EXEMPTION_INR - utilizedExemption);
      const exemptionClaimed = Math.min(gain, remainingExemption);
      const taxableGain = Math.max(0, gain - exemptionClaimed);
      const tax = Math.round(taxableGain * (BUDGET_2024_EQUITY_LTCG_RATE_PCT / 100) * 1.04);

      return {
        grossCapitalGainInr: gain,
        isLongTermCapitalGain: true,
        applicableTaxSection: 'Section 112A (12.5% LTCG with ₹1.25L Exemption)',
        statutoryTaxRatePct: BUDGET_2024_EQUITY_LTCG_RATE_PCT,
        eligibleExemptionSection112AInr: exemptionClaimed,
        taxableCapitalGainInr: taxableGain,
        netTaxPayableInr: tax,
        netPostTaxRedemptionProceedsInr: sell - tax,
        effectiveTaxDragPct: gain > 0 ? Number(((tax / gain) * 100).toFixed(2)) : 0,
        statutoryAdvisory: `Held > 12 months: Claimed ₹${exemptionClaimed.toLocaleString('en-IN')} exemption under revised ₹1.25 Lakh limit. Balance taxed at 12.5%. Tax due: ₹${tax.toLocaleString('en-IN')}.`,
      };
    } else {
      // STCG 20% under Section 111A
      const tax = Math.round(gain * (BUDGET_2024_EQUITY_STCG_RATE_PCT / 100) * 1.04);
      return {
        grossCapitalGainInr: gain,
        isLongTermCapitalGain: false,
        applicableTaxSection: 'Section 111A (20% STCG)',
        statutoryTaxRatePct: BUDGET_2024_EQUITY_STCG_RATE_PCT,
        eligibleExemptionSection112AInr: 0,
        taxableCapitalGainInr: gain,
        netTaxPayableInr: tax,
        netPostTaxRedemptionProceedsInr: sell - tax,
        effectiveTaxDragPct: gain > 0 ? Number(((tax / gain) * 100).toFixed(2)) : 0,
        statutoryAdvisory: `Held <= 12 months: Taxed at revised 20% STCG rate under Section 111A. Tax due: ₹${tax.toLocaleString('en-IN')}. Hold past 12 months to save ~7.5% in tax!`,
      };
    }
  }

  // 3. Hybrid / Multi-Asset / International (35% to 65% equity)
  const isHybridLtcg = months > 24;
  if (isHybridLtcg) {
    const tax = Math.round(gain * (BUDGET_2024_HYBRID_LTCG_RATE_PCT / 100) * 1.04);
    return {
      grossCapitalGainInr: gain,
      isLongTermCapitalGain: true,
      applicableTaxSection: 'Section 112 (12.5% LTCG without Indexation)',
      statutoryTaxRatePct: BUDGET_2024_HYBRID_LTCG_RATE_PCT,
      eligibleExemptionSection112AInr: 0,
      taxableCapitalGainInr: gain,
      netTaxPayableInr: tax,
      netPostTaxRedemptionProceedsInr: sell - tax,
      effectiveTaxDragPct: gain > 0 ? Number(((tax / gain) * 100).toFixed(2)) : 0,
      statutoryAdvisory: `Held > 24 months: Taxed at 12.5% LTCG without indexation under Finance Act 2024. Tax due: ₹${tax.toLocaleString('en-IN')}.`,
    };
  } else {
    const tax = Math.round(gain * slabRate);
    return {
      grossCapitalGainInr: gain,
      isLongTermCapitalGain: false,
      applicableTaxSection: 'Section 56 (STCG at Slab Rate)',
      statutoryTaxRatePct: (input.investorTaxSlabPct ?? 30) * 1.04,
      eligibleExemptionSection112AInr: 0,
      taxableCapitalGainInr: gain,
      netTaxPayableInr: tax,
      netPostTaxRedemptionProceedsInr: sell - tax,
      effectiveTaxDragPct: gain > 0 ? Number(((tax / gain) * 100).toFixed(2)) : 0,
      statutoryAdvisory: `Held <= 24 months: Taxed at slab rates as Short-Term Capital Gain. Tax due: ₹${tax.toLocaleString('en-IN')}.`,
    };
  }
}
