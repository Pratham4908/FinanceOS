export interface EvLoanTaxProfile {
  loanSanctionDate: string; // must be between 1 April 2019 and 31 March 2023
  annualInterestPaidInr: number; // e.g. ₹95,000
  loanTenureYears: number; // e.g. 5 years
  taxSlabRatePct?: number; // e.g. 30% slab (+ 4% cess = 31.2%)
}

export interface EvSection80eebReport {
  isEligible80eeb: boolean;
  annualInterestClaimedInr: number; // capped at ₹1,50,000
  annualTaxSavedInr: number;
  totalCareerTaxSavedInr: number;
  effectiveInterestRateReductionPct: number;
  complianceNotice: string;
}

export const SECTION_80EEB_MAX_LIMIT = 150000; // ₹1,50,000 annual deduction

/**
 * Calculates Section 80EEB Electric Vehicle Loan Interest Tax Exemption.
 */
export function calculateEvSection80eeb(profile: EvLoanTaxProfile): EvSection80eebReport {
  const sanctionDate = new Date(profile.loanSanctionDate);
  const minDate = new Date("2019-04-01");
  const maxDate = new Date("2023-03-31");

  const isEligible = sanctionDate >= minDate && sanctionDate <= maxDate;

  const rawInterest = Math.max(0, profile.annualInterestPaidInr);
  const claim = isEligible ? Math.min(SECTION_80EEB_MAX_LIMIT, rawInterest) : 0;
  const slabRate = ((profile.taxSlabRatePct ?? 30) / 100) * 1.04;
  const annualTaxSaved = Math.round(claim * slabRate);
  const tenure = Math.max(1, profile.loanTenureYears);
  const totalTaxSaved = annualTaxSaved * tenure;

  const effectiveReduction = isEligible ? Number((slabRate * 100).toFixed(1)) : 0;

  return {
    isEligible80eeb: isEligible,
    annualInterestClaimedInr: claim,
    annualTaxSavedInr: annualTaxSaved,
    totalCareerTaxSavedInr: totalTaxSaved,
    effectiveInterestRateReductionPct: effectiveReduction,
    complianceNotice: isEligible
      ? "Loan was sanctioned between 01-Apr-2019 and 31-Mar-2023. You can continue claiming up to ₹1.5L annual interest deduction until loan maturity."
      : "Ineligible: Section 80EEB requires the EV loan to have been sanctioned between 1 April 2019 and 31 March 2023.",
  };
}

