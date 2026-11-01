export interface ScssEnhancedInput {
  depositAmountInr: number; // Max ₹30,000,000 (₹30 Lakhs)
  depositorAgeYears: number; // Must be >= 60 (or 55 for VRS)
  isForm15hSubmitted?: boolean; // Avoids 10% TDS under Section 194A
  interestRatePct?: number; // 8.20% p.a.
  taxSlabRatePct?: number; // e.g. 30%
}

export interface ScssEnhancedReport {
  depositAmountInr: number;
  statutoryMaxLimitInr: number; // ₹30,00,000
  isWithinStatutoryLimit: boolean;
  quarterlyInterestPayoutInr: number;
  annualInterestPayoutInr: number;
  total5YearInterestInr: number;
  section80cDeductionYear1Inr: number; // Max ₹1,50,000
  section80TtbExemptionInr: number; // ₹50,000 annual interest deduction
  taxableAnnualInterestInr: number;
  annualTdsWithheldInr: number; // 10% TDS under 194A if > ₹50k and no Form 15H
  sovereignInterestRatePct: number;
  statutorySummary: string;
}

export const SCSS_MAX_DEPOSIT_LIMIT_INR = 3000000; // Enhanced to ₹30 Lakhs
export const SCSS_DEFAULT_RATE_PCT = 8.20;
export const SCSS_SEC_80C_MAX_INR = 150000;
export const SCSS_SEC_80TTB_MAX_INR = 50000;

/**
 * Models the enhanced Senior Citizen Savings Scheme (SCSS) ₹30 Lakh deposit ceiling,
 * quarterly compounding payouts at 8.2%, and Section 80C + 80TTB tax shields.
 */
export function calculateScssEnhanced(input: ScssEnhancedInput): ScssEnhancedReport {
  const rawDeposit = Math.max(1000, input.depositAmountInr);
  const eligibleDeposit = Math.min(SCSS_MAX_DEPOSIT_LIMIT_INR, rawDeposit);
  const isWithin = rawDeposit <= SCSS_MAX_DEPOSIT_LIMIT_INR;
  const ratePct = input.interestRatePct ?? SCSS_DEFAULT_RATE_PCT;
  const hasForm15H = Boolean(input.isForm15hSubmitted);

  const annualInterest = Math.round(eligibleDeposit * (ratePct / 100));
  const quarterlyInterest = Math.round(annualInterest / 4);
  const total5Year = annualInterest * 5;

  const ded80c = Math.min(SCSS_SEC_80C_MAX_INR, eligibleDeposit);
  const ded80ttb = Math.min(SCSS_SEC_80TTB_MAX_INR, annualInterest);
  const taxableInterest = Math.max(0, annualInterest - ded80ttb);

  // 10% TDS under Section 194A if interest > ₹50,000 and Form 15H is not submitted
  const isTdsTriggered = annualInterest > SCSS_SEC_80TTB_MAX_INR && !hasForm15H;
  const tds = isTdsTriggered ? Math.round(annualInterest * 0.10) : 0;

  return {
    depositAmountInr: eligibleDeposit,
    statutoryMaxLimitInr: SCSS_MAX_DEPOSIT_LIMIT_INR,
    isWithinStatutoryLimit: isWithin,
    quarterlyInterestPayoutInr: quarterlyInterest,
    annualInterestPayoutInr: annualInterest,
    total5YearInterestInr: total5Year,
    section80cDeductionYear1Inr: ded80c,
    section80TtbExemptionInr: ded80ttb,
    taxableAnnualInterestInr: taxableInterest,
    annualTdsWithheldInr: tds,
    sovereignInterestRatePct: ratePct,
    statutorySummary: `₹${eligibleDeposit.toLocaleString('en-IN')} deposited in SCSS yields guaranteed ₹${quarterlyInterest.toLocaleString('en-IN')}/quarter (₹${annualInterest.toLocaleString('en-IN')}/yr) at 8.2% sovereign rate. Total 5Y interest: +₹${total5Year.toLocaleString('en-IN')}. Section 80C claimed: ₹${ded80c.toLocaleString('en-IN')}.`,
  };
}
