export type GmsDepositTenor = 'SHORT_TERM_STBD_3Y' | 'MEDIUM_TERM_MTGD_7Y' | 'LONG_TERM_LTGD_15Y';

export interface GoldMonetizationInput {
  goldWeightGrams: number; // Minimum 10 grams (no upper limit!)
  prevailingGoldRatePerGramInr?: number; // e.g. ₹7,200
  depositTenorOption?: GmsDepositTenor;
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface GoldMonetizationReport {
  goldWeightGrams: number;
  initialGoldValuationInr: number;
  tenorYears: number;
  annualInterestRatePct: number; // 2.50% for LTGD, 2.25% for MTGD, 0.75% for STBD
  annualInterestEarnedGrams: number;
  annualCashInterestPaidInr: number;
  cumulativeInterestOverTenureInr: number;
  taxSavedVsTaxableBondInr: number; // 100% Tax-Free under Sec 10(15)
  capitalGainsTaxExemptStatus: string;
  sovereignSecurityRating: string;
}

export const GMS_MIN_DEPOSIT_GRAMS = 10;
export const GMS_RATE_LTGD_PCT = 2.50; // 12-15 years
export const GMS_RATE_MTGD_PCT = 2.25; // 5-7 years
export const GMS_RATE_STBD_PCT = 0.75; // 1-3 years

/**
 * Calculates interest yields, compounding in gold grams, and Section 10(15) tax-free status
 * for Government of India Revamped Gold Monetization Scheme (R-GMS).
 */
export function calculateGoldMonetizationScheme(input: GoldMonetizationInput): GoldMonetizationReport {
  const grams = Math.max(GMS_MIN_DEPOSIT_GRAMS, input.goldWeightGrams);
  const goldPrice = input.prevailingGoldRatePerGramInr ?? 7200;
  const initialValue = Math.round(grams * goldPrice);
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  const tenorOption = input.depositTenorOption ?? 'LONG_TERM_LTGD_15Y';
  let ratePct = GMS_RATE_LTGD_PCT;
  let years = 15;

  if (tenorOption === 'MEDIUM_TERM_MTGD_7Y') {
    ratePct = GMS_RATE_MTGD_PCT;
    years = 7;
  } else if (tenorOption === 'SHORT_TERM_STBD_3Y') {
    ratePct = GMS_RATE_STBD_PCT;
    years = 3;
  }

  // Interest in gold grams per year: grams * (rate / 100)
  const annualInterestGrams = Number((grams * (ratePct / 100)).toFixed(3));
  const annualCashInterest = Math.round(annualInterestGrams * goldPrice);
  const cumulativeInterest = annualCashInterest * years;

  // Tax saved under Section 10(15)(viid) vs a taxable fixed deposit
  const taxSaved = Math.round(cumulativeInterest * slabRate);

  return {
    goldWeightGrams: grams,
    initialGoldValuationInr: initialValue,
    tenorYears: years,
    annualInterestRatePct: ratePct,
    annualInterestEarnedGrams: annualInterestGrams,
    annualCashInterestPaidInr: annualCashInterest,
    cumulativeInterestOverTenureInr: cumulativeInterest,
    taxSavedVsTaxableBondInr: taxSaved,
    capitalGainsTaxExemptStatus: '100% EXEMPT from Capital Gains Tax under Section 2(14)(vi) and Section 10(15)(viid).',
    sovereignSecurityRating: 'Central Government Sovereign Guarantee issued via designated Scheduled Commercial Banks.',
  };
}
