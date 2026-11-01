export interface Section80ggaInput {
  hasIncomeFromBusinessOrProfession: boolean; // Section 80GGA is ONLY available to individuals WITHOUT business/profession income
  donationAmountInr: number; // e.g. ₹50,000
  isPaidInCash?: boolean; // cash > ₹2,000 is disallowed
  approvedResearchInstitutionName: string;
  taxSlabRatePct?: number; // 30% (+ 4% cess = 31.2%)
}

export interface Section80ggaReport {
  isEligibleForDeduction: boolean;
  eligibleDeductionInr: number; // 100% of donation amount
  annualDirectTaxSavedInr: number;
  ineligibilityReason?: string;
  statutoryLimitText: string;
}

export const MAX_CASH_DONATION_80GGA = 2000; // max ₹2,000 in cash

/**
 * Calculates Section 80GGA 100% Tax Deduction for Scientific Research & Rural Development.
 */
export function calculateSection80gga(input: Section80ggaInput): Section80ggaReport {
  const amount = Math.max(0, input.donationAmountInr);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  let isEligible = true;
  let reason: string | undefined = undefined;

  if (input.hasIncomeFromBusinessOrProfession) {
    isEligible = false;
    reason = "Ineligible: Section 80GGA is strictly for taxpayers who DO NOT have income from business or profession (such persons claim under Section 35).";
  } else if (input.isPaidInCash && amount > MAX_CASH_DONATION_80GGA) {
    isEligible = false;
    reason = "Ineligible: Cash donations exceeding ₹2,000 are not allowed for deduction under Section 80GGA.";
  }

  const eligibleDeduction = isEligible ? amount : 0;
  const taxSaved = Math.round(eligibleDeduction * slabRate);

  return {
    isEligibleForDeduction: isEligible,
    eligibleDeductionInr: eligibleDeduction,
    annualDirectTaxSavedInr: taxSaved,
    ineligibilityReason: reason,
    statutoryLimitText: "100% of sum paid to an approved research association, university, or college for scientific research or rural development.",
  };
}

