export interface KvpVsPotdInput {
  investmentAmountInr: number; // e.g. ₹5,00,000
  kvpInterestRatePct?: number; // 7.5% compounded annually (doubles in 115 months / 9 yrs 7 mos)
  potd5YearRatePct?: number; // 7.5% compounded quarterly (effective 7.71% p.a.)
  taxSlabRatePct?: number; // e.g. 30%
}

export interface KvpVsPotdReport {
  principalInr: number;
  kvpMaturityInr: number; // Exactly 2x principal
  kvpDoublingMonths: number; // 115 months
  kvpLockInMonths: number; // 30 months (2.5 years) premature exit lock
  potd5YearMaturityInr: number; // 5-year maturity at quarterly compounding
  potd10YearReinvestedMaturityInr: number; // Compounded over equivalent ~10 years
  section80cEligibleScheme: 'POTD_ONLY' | 'NEITHER';
  potdSection80cTaxSavedInr: number;
  sovereignSafetyRating: string;
  recommendation: string;
}

export const KVP_DOUBLING_MONTHS = 115;
export const KVP_LOCK_IN_MONTHS = 30;
export const KVP_DEFAULT_RATE_PCT = 7.50;
export const POTD_DEFAULT_5Y_RATE_PCT = 7.50;

/**
 * Compares Kisan Vikas Patra (KVP) guaranteed doubling with 5-Year Post Office Time Deposit (POTD).
 */
export function compareKvpVsPotd(input: KvpVsPotdInput): KvpVsPotdReport {
  const p = Math.max(1000, input.investmentAmountInr);
  const kvpRate = input.kvpInterestRatePct ?? KVP_DEFAULT_RATE_PCT;
  const potdRate = (input.potd5YearRatePct ?? POTD_DEFAULT_5Y_RATE_PCT) / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // KVP doubles principal in 115 months
  const kvpMaturity = p * 2;

  // POTD quarterly compounding: (1 + r/4)^4 - 1
  const potdEffectiveAnnual = Math.pow(1 + potdRate / 4, 4) - 1;
  const potd5YearMaturity = Math.round(p * Math.pow(1 + potdEffectiveAnnual, 5));

  // POTD reinvested for 10 years (close to KVP 9.58 years)
  const potd10YearMaturity = Math.round(p * Math.pow(1 + potdEffectiveAnnual, 9.5833));

  // POTD 5-year qualifies under Section 80C up to ₹1.5L; KVP does NOT qualify for 80C
  const eligible80cDeposit = Math.min(150000, p);
  const potdTaxSaved = Math.round(eligible80cDeposit * slabRate);

  return {
    principalInr: p,
    kvpMaturityInr: kvpMaturity,
    kvpDoublingMonths: KVP_DOUBLING_MONTHS,
    kvpLockInMonths: KVP_LOCK_IN_MONTHS,
    potd5YearMaturityInr: potd5YearMaturity,
    potd10YearReinvestedMaturityInr: potd10YearMaturity,
    section80cEligibleScheme: 'POTD_ONLY',
    potdSection80cTaxSavedInr: potdTaxSaved,
    sovereignSafetyRating: '100% Central Government Sovereign Guarantee on both India Post schemes.',
    recommendation:
      potd10YearMaturity > kvpMaturity
        ? `POTD quarterly compounding beats KVP: Reinvesting POTD yields ₹${potd10YearMaturity.toLocaleString('en-IN')} vs KVP ₹${kvpMaturity.toLocaleString('en-IN')}, plus ₹${potdTaxSaved.toLocaleString('en-IN')} upfront 80C tax deduction.`
        : `KVP offers guaranteed doubling of ₹${kvpMaturity.toLocaleString('en-IN')} with no reinvestment rate risk.`,
  };
}

