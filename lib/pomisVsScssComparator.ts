export interface PomisVsScssInput {
  depositAmountInr: number; // e.g. ₹9,00,000
  pomisInterestRatePct?: number; // 7.40% p.a. monthly
  scssInterestRatePct?: number; // 8.20% p.a. quarterly
  investorAgeYears?: number; // 60+ for SCSS
  taxSlabRatePct?: number; // e.g. 30%
}

export interface SchemeSummary {
  schemeName: string;
  depositAmountInr: number;
  interestRatePct: number;
  payoutFrequency: 'MONTHLY' | 'QUARTERLY';
  payoutPerPeriodInr: number;
  annualGrossInterestInr: number;
  section80cEligible: boolean;
  section80cTaxSavedInr: number;
  maxDepositCeilingInr: number;
  sovereignSafety: string;
}

export interface PomisVsScssReport {
  pomis: SchemeSummary;
  scss: SchemeSummary;
  isEligibleForScss: boolean;
  annualInterestLeadInr: number; // SCSS vs POMIS
  cumulative5YearSpreadInr: number;
  recommendation: string;
}

export const POMIS_MAX_SINGLE_INR = 900000;
export const POMIS_MAX_JOINT_INR = 1500000;
export const SCSS_MAX_DEPOSIT_INR = 3000000;
export const POMIS_RATE_DEFAULT_PCT = 7.40;
export const SCSS_RATE_DEFAULT_PCT = 8.20;

/**
 * Compares Post Office Monthly Income Scheme (POMIS) vs Senior Citizen Savings Scheme (SCSS)
 * on cashflows, payout cadence, Section 80C benefits, and deposit ceilings.
 */
export function comparePomisVsScss(input: PomisVsScssInput): PomisVsScssReport {
  const p = Math.max(1000, input.depositAmountInr);
  const pomisRate = input.pomisInterestRatePct ?? POMIS_RATE_DEFAULT_PCT;
  const scssRate = input.scssInterestRatePct ?? SCSS_RATE_DEFAULT_PCT;
  const age = input.investorAgeYears ?? 62;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const isEligibleForScss = age >= 60;

  // POMIS: Monthly payout
  const pomisEffectiveDeposit = Math.min(POMIS_MAX_SINGLE_INR, p);
  const pomisAnnualGross = Math.round(pomisEffectiveDeposit * (pomisRate / 100));
  const pomisMonthlyPayout = Math.round(pomisAnnualGross / 12);

  // SCSS: Quarterly payout (1st of Apr, Jul, Oct, Jan)
  const scssEffectiveDeposit = Math.min(SCSS_MAX_DEPOSIT_INR, p);
  const scssAnnualGross = Math.round(scssEffectiveDeposit * (scssRate / 100));
  const scssQuarterlyPayout = Math.round(scssAnnualGross / 4);
  const scss80cTaxSaved = Math.round(Math.min(150000, scssEffectiveDeposit) * slabRate);

  const annualSpread = scssAnnualGross - pomisAnnualGross;
  const fiveYearSpread = annualSpread * 5;

  return {
    pomis: {
      schemeName: 'Post Office Monthly Income Scheme (POMIS)',
      depositAmountInr: pomisEffectiveDeposit,
      interestRatePct: pomisRate,
      payoutFrequency: 'MONTHLY',
      payoutPerPeriodInr: pomisMonthlyPayout,
      annualGrossInterestInr: pomisAnnualGross,
      section80cEligible: false,
      section80cTaxSavedInr: 0,
      maxDepositCeilingInr: POMIS_MAX_SINGLE_INR,
      sovereignSafety: '100% Central Government Sovereign Guarantee',
    },
    scss: {
      schemeName: 'Senior Citizen Savings Scheme (SCSS)',
      depositAmountInr: scssEffectiveDeposit,
      interestRatePct: scssRate,
      payoutFrequency: 'QUARTERLY',
      payoutPerPeriodInr: scssQuarterlyPayout,
      annualGrossInterestInr: scssAnnualGross,
      section80cEligible: true,
      section80cTaxSavedInr: scss80cTaxSaved,
      maxDepositCeilingInr: SCSS_MAX_DEPOSIT_INR,
      sovereignSafety: '100% Central Government Sovereign Guarantee with Sec 80C deduction',
    },
    isEligibleForScss,
    annualInterestLeadInr: annualSpread,
    cumulative5YearSpreadInr: fiveYearSpread,
    recommendation: isEligibleForScss
      ? `SCSS yields +₹${annualSpread.toLocaleString('en-IN')}/year higher return (8.2% vs 7.4%) plus ₹${scss80cTaxSaved.toLocaleString('en-IN')} upfront 80C tax deduction.`
      : `Investor is under 60. POMIS is the ideal sovereign monthly income solution with ₹9L single / ₹15L joint cap.`,
  };
}

