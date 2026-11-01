export interface BharatBondInput {
  investmentAmountInr: number;
  indicativeYtmPct?: number; // e.g. 7.45%
  tenorYears?: number; // Target maturity tenor e.g. 5 or 10 years
  isPurchasedPreApril2023?: boolean; // Grandfathered under Section 50AA
  taxSlabRatePct?: number; // e.g. 30%
}

export interface BharatBondReport {
  principalInr: number;
  indicativeYtmPct: number;
  tenorYears: number;
  estimatedMaturityInr: number;
  grossCapitalGainInr: number;
  taxRegimeApplied: 'PRE_2023_INDEXATION_20PCT' | 'POST_2023_SLAB_RATE_50AA';
  estimatedTaxPayableInr: number;
  netPostTaxMaturityInr: number;
  expenseRatioPct: number; // 0.0005% - lowest in India
  psuCreditQuality: string;
}

export const BHARAT_BOND_EXPENSE_RATIO_PCT = 0.0005;

/**
 * Calculates maturity value and tax liability for Bharat Bond Target Maturity ETF
 * comparing Section 50AA (post April 1, 2023) vs grandfathered pre-2023 indexation.
 */
export function calculateBharatBondEtf(input: BharatBondInput): BharatBondReport {
  const p = Math.max(1000, input.investmentAmountInr);
  const ytmPct = input.indicativeYtmPct ?? 7.45;
  const ytm = ytmPct / 100;
  const tenor = Math.max(1, input.tenorYears ?? 5);
  const isGrandfathered = Boolean(input.isPurchasedPreApril2023);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // Compounded annual growth: A = P * (1 + ytm)^t
  const estimatedMaturity = Math.round(p * Math.pow(1 + ytm, tenor));
  const gain = estimatedMaturity - p;

  let taxPayable = 0;
  let taxRegime: BharatBondReport['taxRegimeApplied'] = 'POST_2023_SLAB_RATE_50AA';

  if (isGrandfathered && tenor >= 3) {
    taxRegime = 'PRE_2023_INDEXATION_20PCT';
    // Assume 4% average CII inflation indexation
    const indexedCost = p * Math.pow(1.04, tenor);
    const indexedGain = Math.max(0, estimatedMaturity - indexedCost);
    taxPayable = Math.round(indexedGain * 0.208); // 20% + 4% cess
  } else {
    taxPayable = Math.round(gain * slabRate);
  }

  const postTaxMaturity = estimatedMaturity - taxPayable;

  return {
    principalInr: p,
    indicativeYtmPct: ytmPct,
    tenorYears: tenor,
    estimatedMaturityInr: estimatedMaturity,
    grossCapitalGainInr: gain,
    taxRegimeApplied: taxRegime,
    estimatedTaxPayableInr: taxPayable,
    netPostTaxMaturityInr: postTaxMaturity,
    expenseRatioPct: BHARAT_BOND_EXPENSE_RATIO_PCT,
    psuCreditQuality: 'AAA-rated Central Public Sector Enterprises (REC, PFC, NTPC, NHAI).',
  };
}

