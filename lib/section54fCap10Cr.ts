export interface Section54fInput {
  netSaleConsiderationInr: number; // e.g. ₹15,00,00,000 (₹15 Crore)
  capitalGainsEarnedInr: number; // e.g. ₹9,00,00,000 (₹9 Crore)
  costOfNewResidentialHouseInr: number; // e.g. ₹14,00,00,000 (₹14 Crore)
  ownsMoreThanOneHouseOnSaleDate: boolean; // Must be false for 54F eligibility
  taxSlabRatePct?: number; // e.g. 12.5% LTCG post Budget 2024
}

export interface Section54fReport {
  netSaleConsiderationInr: number;
  capitalGainsEarnedInr: number;
  costOfNewHouseBeforeCapInr: number;
  costOfNewHouseCappedAt10CrInr: number; // Max ₹10 Crore under Finance Act 2023
  statutoryCapApplied: boolean;
  isEligibleForSection54F: boolean;
  calculatedSection54fExemptionInr: number;
  taxableCapitalGainsInr: number;
  taxPayableInr: number; // At 12.5% + 4% cess
  statutoryGuidance: string;
}

export const SEC_54F_STATUTORY_MAX_CAP_INR = 100000000; // ₹10 Crores

/**
 * Calculates Section 54F long-term capital gains tax exemption,
 * applying Finance Act 2023 statutory ₹10 Crore capping on new residential property investments.
 */
export function calculateSection54fExemption(input: Section54fInput): Section54fReport {
  const consideration = Math.max(1, input.netSaleConsiderationInr);
  const gain = Math.max(0, input.capitalGainsEarnedInr);
  const rawHouseCost = Math.max(0, input.costOfNewResidentialHouseInr);
  const isCapApplied = rawHouseCost > SEC_54F_STATUTORY_MAX_CAP_INR;
  const cappedCost = Math.min(SEC_54F_STATUTORY_MAX_CAP_INR, rawHouseCost);

  if (input.ownsMoreThanOneHouseOnSaleDate) {
    return {
      netSaleConsiderationInr: consideration,
      capitalGainsEarnedInr: gain,
      costOfNewHouseBeforeCapInr: rawHouseCost,
      costOfNewHouseCappedAt10CrInr: cappedCost,
      statutoryCapApplied: isCapApplied,
      isEligibleForSection54F: false,
      calculatedSection54fExemptionInr: 0,
      taxableCapitalGainsInr: gain,
      taxPayableInr: Math.round(gain * 0.125 * 1.04),
      statutoryGuidance: 'DISQUALIFIED: Taxpayer owned more than one residential house on the date of transfer. Section 54F cannot be claimed.',
    };
  }

  // Section 54F Formula: Gain * (Capped Cost / Consideration)
  const proportion = Math.min(1.0, cappedCost / consideration);
  const exemption = Math.round(gain * proportion);
  const taxableGain = Math.max(0, gain - exemption);
  const tax = Math.round(taxableGain * 0.125 * 1.04);

  return {
    netSaleConsiderationInr: consideration,
    capitalGainsEarnedInr: gain,
    costOfNewHouseBeforeCapInr: rawHouseCost,
    costOfNewHouseCappedAt10CrInr: cappedCost,
    statutoryCapApplied: isCapApplied,
    isEligibleForSection54F: true,
    calculatedSection54fExemptionInr: exemption,
    taxableCapitalGainsInr: taxableGain,
    taxPayableInr: tax,
    statutoryGuidance: isCapApplied
      ? `FINANCE ACT 2023 CAPPING: Investment of ₹${rawHouseCost.toLocaleString('en-IN')} capped at statutory ₹10 Crores. Exempted ₹${exemption.toLocaleString('en-IN')}; balance ₹${taxableGain.toLocaleString('en-IN')} is taxable.`
      : `SECTION 54F EXEMPTION: ₹${exemption.toLocaleString('en-IN')} capital gain exempted by investing ₹${cappedCost.toLocaleString('en-IN')} into new house property.`,
  };
}
