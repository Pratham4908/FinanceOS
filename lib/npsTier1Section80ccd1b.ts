export interface Nps80ccd1bInput {
  annualContributionInr: number; // e.g. ₹50,000 (statutory cap ₹50,000)
  currentAgeYears: number; // e.g. 30
  retirementAgeYears?: number; // default 60
  expectedAnnualReturnPct?: number; // default 10.0%
  taxSlabRatePct?: number; // default 30%
}

export interface Nps80ccd1bReport {
  annualContributionInr: number;
  eligible80ccd1bDeductionInr: number; // Max ₹50,000
  annualTaxSavedInr: number; // e.g. ₹15,600
  yearsToRetirement: number;
  totalPersonalContributionsInr: number;
  projectedRetirementCorpusAt60Inr: number;
  taxFreeLumpSum60PctInr: number; // 60% tax-free under Section 10(12A)
  mandatoryAnnuity40PctInr: number; // 40% for lifelong pension
  estimatedMonthlyPensionAt60Inr: number; // At 6% annuity rate
  statutorySummary: string;
}

export const SEC_80CCD_1B_MAX_CAP_INR = 50000;
export const DEFAULT_NPS_RETURN_PCT = 10.0;
export const DEFAULT_ANNUITY_YIELD_PCT = 6.0;

/**
 * Models Section 80CCD(1B) exclusive ₹50,000 NPS Tier-1 tax deduction,
 * compounding over working horizons, 60% tax-free exit, and 40% annuity cashflow.
 */
export function calculateNpsTier1Section80ccd1b(input: Nps80ccd1bInput): Nps80ccd1bReport {
  const contr = Math.max(1000, input.annualContributionInr);
  const eligibleDed = Math.min(SEC_80CCD_1B_MAX_CAP_INR, contr);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const annualTaxSaved = Math.round(eligibleDed * slabRate);

  const curAge = Math.max(18, Math.min(59, input.currentAgeYears));
  const retAge = Math.max(curAge + 1, input.retirementAgeYears ?? 60);
  const years = retAge - curAge;
  const r = (input.expectedAnnualReturnPct ?? DEFAULT_NPS_RETURN_PCT) / 100;

  // Future value of annual annuity deposit
  // FV = P * (( (1 + r)^n - 1 ) / r) * (1 + r)
  const fv = Math.round(eligibleDed * ((Math.pow(1 + r, years) - 1) / r) * (1 + r));
  const totalContr = eligibleDed * years;

  const lumpSum60 = Math.round(fv * 0.60);
  const annuity40 = Math.round(fv * 0.40);
  const monthlyPension = Math.round((annuity40 * (DEFAULT_ANNUITY_YIELD_PCT / 100)) / 12);

  return {
    annualContributionInr: contr,
    eligible80ccd1bDeductionInr: eligibleDed,
    annualTaxSavedInr: annualTaxSaved,
    yearsToRetirement: years,
    totalPersonalContributionsInr: totalContr,
    projectedRetirementCorpusAt60Inr: fv,
    taxFreeLumpSum60PctInr: lumpSum60,
    mandatoryAnnuity40PctInr: annuity40,
    estimatedMonthlyPensionAt60Inr: monthlyPension,
    statutorySummary: `Investing ₹${eligibleDed.toLocaleString('en-IN')}/yr saves ₹${annualTaxSaved.toLocaleString('en-IN')} tax every year (over Section 80C) and builds a ₹${fv.toLocaleString('en-IN')} retirement corpus. ₹${lumpSum60.toLocaleString('en-IN')} (60%) is 100% TAX-FREE at age 60!`,
  };
}
