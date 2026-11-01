export interface Nps80ccdInput {
  annualContributionInr: number; // e.g. ₹50,000 (statutory limit under 80CCD(1B))
  currentAge: number; // e.g. 30
  retirementAge?: number; // default 60
  expectedNpsCagrPct?: number; // e.g. 10.5% (historically 10-12% in Scheme E/C/G)
  taxSlabRatePct?: number; // e.g. 30% slab (+ 4% cess = 31.2%)
}

export interface Nps80ccdReport {
  annualDeductionClaimedInr: number; // capped at ₹50,000 under 80CCD(1B)
  annualDirectTaxSavedInr: number;
  totalTaxSavedOverCareerInr: number;
  totalPrincipalInvestedInr: number;
  projectedRetirementCorpusInr: number;
  taxFreeLumpSum60PctInr: number; // 60% is 100% tax free at age 60
  annuityCorpus40PctInr: number; // 40% mandatory annuity
  estimatedMonthlyPensionInr: number; // ~6.5% annuity yield
  wealthMultiplier: number;
}

export const SECTION_80CCD_1B_MAX_LIMIT = 50000; // ₹50,000 exclusive deduction

/**
 * Calculates Section 80CCD(1B) NPS ₹50k Exclusive Tax Shield & 60-Year Retirement Compounding.
 */
export function calculateNps80ccd(input: Nps80ccdInput): Nps80ccdReport {
  const annualContrib = Math.max(1000, input.annualContributionInr);
  const eligibleDeduction = Math.min(SECTION_80CCD_1B_MAX_LIMIT, annualContrib);

  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const annualTaxSaved = Math.round(eligibleDeduction * slabRate);

  const curAge = Math.max(18, Math.min(59, input.currentAge));
  const retAge = Math.max(curAge + 1, input.retirementAge ?? 60);
  const careerYears = retAge - curAge;

  const totalInvested = annualContrib * careerYears;
  const totalTaxSavedOverCareer = annualTaxSaved * careerYears;

  const cagr = (input.expectedNpsCagrPct ?? 10.5) / 100;

  // Future Value of Annual Annuity Compounding: FV = P * [((1+r)^n - 1) / r] * (1+r)
  let corpus = 0;
  for (let yr = 1; yr <= careerYears; yr++) {
    corpus = (corpus + annualContrib) * (1 + cagr);
  }
  const projectedCorpusRounded = Math.round(corpus);

  // At 60: 60% tax-free lump sum, 40% mandatory annuity
  const lumpSum60 = Math.round(projectedCorpusRounded * 0.6);
  const annuity40 = Math.round(projectedCorpusRounded * 0.4);
  // Estimated monthly pension at 6.5% sovereign annuity rate
  const monthlyPension = Math.round((annuity40 * 0.065) / 12);

  const multiplier = Number((projectedCorpusRounded / totalInvested).toFixed(1));

  return {
    annualDeductionClaimedInr: eligibleDeduction,
    annualDirectTaxSavedInr: annualTaxSaved,
    totalTaxSavedOverCareerInr: totalTaxSavedOverCareer,
    totalPrincipalInvestedInr: totalInvested,
    projectedRetirementCorpusInr: projectedCorpusRounded,
    taxFreeLumpSum60PctInr: lumpSum60,
    annuityCorpus40PctInr: annuity40,
    estimatedMonthlyPensionInr: monthlyPension,
    wealthMultiplier: multiplier,
  };
}

