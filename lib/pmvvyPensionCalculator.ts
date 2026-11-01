export interface PmvvyInput {
  purchasePriceInr: number; // Max ₹15,00,000 per senior citizen
  pensionFrequency?: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY';
  seniorCitizenAgeYears?: number; // Minimum 60 years
}

export interface PmvvyReport {
  purchasePriceInr: number;
  assuredInterestRatePct: number; // 7.40% p.a. monthly, up to 7.66% annual equivalent
  pensionAmountPerPeriodInr: number;
  annualTotalPensionInr: number;
  tenureYears: number; // 10 years
  maturityRefundInr: number; // 100% of purchase price returned
  prematureSurrenderRefundInr: number; // 98% of purchase price returned for critical illness
  isEligibleAge: boolean;
  governmentSovereignGuarantee: string;
}

export const PMVVY_MAX_PURCHASE_PRICE_INR = 1500000;
export const PMVVY_MIN_PURCHASE_PRICE_INR = 156658;
export const PMVVY_TENURE_YEARS = 10;
export const PMVVY_MONTHLY_RATE_PCT = 7.40;

/**
 * Calculates Pradhan Mantri Vaya Vandana Yojana (PMVVY) pension flows,
 * operated by Life Insurance Corporation of India (LIC) with Central Government backing.
 */
export function calculatePmvvyPension(input: PmvvyInput): PmvvyReport {
  const age = input.seniorCitizenAgeYears ?? 62;
  const isEligible = age >= 60;
  const price = Math.min(
    PMVVY_MAX_PURCHASE_PRICE_INR,
    Math.max(PMVVY_MIN_PURCHASE_PRICE_INR, input.purchasePriceInr)
  );

  const freq = input.pensionFrequency ?? 'MONTHLY';

  // Base interest rate is 7.40% p.a. for monthly mode
  let effectiveRatePct = PMVVY_MONTHLY_RATE_PCT;
  let periodsPerYear = 12;

  if (freq === 'QUARTERLY') {
    effectiveRatePct = 7.45;
    periodsPerYear = 4;
  } else if (freq === 'HALF_YEARLY') {
    effectiveRatePct = 7.52;
    periodsPerYear = 2;
  } else if (freq === 'YEARLY') {
    effectiveRatePct = 7.66;
    periodsPerYear = 1;
  }

  const annualPension = Math.round(price * (effectiveRatePct / 100));
  const pensionPerPeriod = Math.round(annualPension / periodsPerYear);
  const prematureSurrender = Math.round(price * 0.98); // 98% refund for self/spouse critical illness

  return {
    purchasePriceInr: price,
    assuredInterestRatePct: effectiveRatePct,
    pensionAmountPerPeriodInr: pensionPerPeriod,
    annualTotalPensionInr: annualPension,
    tenureYears: PMVVY_TENURE_YEARS,
    maturityRefundInr: price,
    prematureSurrenderRefundInr: prematureSurrender,
    isEligibleAge: isEligible,
    governmentSovereignGuarantee:
      'Subsidized and 100% guaranteed by Ministry of Finance, Government of India through LIC.',
  };
}

