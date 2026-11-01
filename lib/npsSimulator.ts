export interface NpsParameters {
  currentAge: number;
  monthlyContribution: number;
  expectedAnnualReturnPct: number; // e.g. 10%
  annuityPercentAtSixty: number; // minimum 40%
  expectedAnnuityRatePct: number; // typically 6.5% for life annuity
}

export interface NpsReport {
  retirementAge: number;
  yearsOfInvestment: number;
  totalInvested: number;
  totalMaturityCorpus: number;
  taxFreeLumpSumAtSixty: number; // 60%
  annuityCorpus: number; // 40%
  monthlyPensionForLife: number;
  annualTaxSaved80Ccd: number; // ₹50k * 30% slab + 4% cess = ₹15,600
}

export const MAX_80CCD_DEDUCTION = 50000;

/**
 * Calculates NPS Tier-1 retirement corpus, lump-sum payout, and monthly lifelong pension.
 */
export function calculateNpsProjections(params: NpsParameters): NpsReport {
  const currentAge = Math.max(18, params.currentAge);
  const retirementAge = 60;
  const years = Math.max(1, retirementAge - currentAge);
  const n = years * 12;
  const r = (params.expectedAnnualReturnPct || 10) / 100 / 12;
  const monthlyInv = Math.max(500, params.monthlyContribution);

  // Future Value of monthly SIP: P * [((1 + r)^n - 1) / r] * (1 + r)
  const totalMaturityCorpus = Math.round(
    monthlyInv * ((Math.pow(1 + r, n) - 1) / r) * (1 + r)
  );

  const totalInvested = monthlyInv * n;

  // Split at age 60:
  const annuityPct = Math.min(100, Math.max(40, params.annuityPercentAtSixty || 40)) / 100;
  const lumpSumPct = 1 - annuityPct;

  const taxFreeLumpSumAtSixty = Math.round(totalMaturityCorpus * lumpSumPct);
  const annuityCorpus = Math.round(totalMaturityCorpus * annuityPct);

  // Lifelong monthly pension from annuity: Annuity Corpus * rate / 12
  const annuityRate = (params.expectedAnnuityRatePct || 6.5) / 100;
  const monthlyPensionForLife = Math.round((annuityCorpus * annuityRate) / 12);

  // Section 80CCD(1B) tax saving (for 30% slab rate + 4% cess = 31.2%)
  const annualTaxSaved80Ccd = Math.round(Math.min(monthlyInv * 12, MAX_80CCD_DEDUCTION) * 0.312);

  return {
    retirementAge,
    yearsOfInvestment: years,
    totalInvested,
    totalMaturityCorpus,
    taxFreeLumpSumAtSixty,
    annuityCorpus,
    monthlyPensionForLife,
    annualTaxSaved80Ccd,
  };
}

