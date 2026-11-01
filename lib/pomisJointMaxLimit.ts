export type PomisAccountType = 'SINGLE_ACCOUNT' | 'JOINT_ACCOUNT';

export interface PomisLimitInput {
  depositAmountInr: number;
  accountType: PomisAccountType;
  numberOfJointHolders?: number; // 2 or 3
  interestRatePct?: number; // default 7.40% p.a.
  investorTaxSlabPct?: number; // default 30%
}

export interface PomisLimitReport {
  depositAmountInr: number;
  statutoryMaxLimitInr: number; // ₹9L (Single) or ₹15L (Joint)
  isWithinStatutoryLimit: boolean;
  excessAmountCappedInr: number;
  monthlyPayoutInr: number;
  annualPayoutInr: number;
  total5YearPayoutInr: number;
  perHolderMonthlyShareInr: number;
  sovereignInterestRatePct: number;
  isTdsDeductedByPostOffice: boolean; // 100% NO TDS
  advisoryGuidance: string;
}

export const POMIS_SINGLE_MAX_LIMIT_INR = 900000;
export const POMIS_JOINT_MAX_LIMIT_INR = 1500000;
export const POMIS_DEFAULT_RATE_PCT = 7.40;
export const POMIS_TENURE_YEARS = 5;

/**
 * Models Post Office Monthly Income Scheme (POMIS) enhanced deposit ceilings
 * (₹9L Single / ₹15L Joint) and calculates guaranteed monthly cash flows at 7.4% p.a.
 */
export function calculatePomisJointLimit(input: PomisLimitInput): PomisLimitReport {
  const isJoint = input.accountType === 'JOINT_ACCOUNT';
  const maxLimit = isJoint ? POMIS_JOINT_MAX_LIMIT_INR : POMIS_SINGLE_MAX_LIMIT_INR;
  const rawDeposit = Math.max(1000, input.depositAmountInr);
  const eligibleDeposit = Math.min(maxLimit, rawDeposit);
  const excess = Math.max(0, rawDeposit - maxLimit);
  const ratePct = input.interestRatePct ?? POMIS_DEFAULT_RATE_PCT;
  const jointCount = isJoint ? Math.min(3, Math.max(2, input.numberOfJointHolders ?? 2)) : 1;

  const annualInterest = Math.round(eligibleDeposit * (ratePct / 100));
  const monthlyPayout = Math.round(annualInterest / 12);
  const total5Year = monthlyPayout * 60;
  const perHolderMonthly = Math.round(monthlyPayout / jointCount);

  return {
    depositAmountInr: eligibleDeposit,
    statutoryMaxLimitInr: maxLimit,
    isWithinStatutoryLimit: excess === 0,
    excessAmountCappedInr: excess,
    monthlyPayoutInr: monthlyPayout,
    annualPayoutInr: annualInterest,
    total5YearPayoutInr: total5Year,
    perHolderMonthlyShareInr: perHolderMonthly,
    sovereignInterestRatePct: ratePct,
    isTdsDeductedByPostOffice: false,
    advisoryGuidance: isJoint
      ? `JOINT POMIS (Max ₹15L): Earn guaranteed ₹${monthlyPayout.toLocaleString('en-IN')}/month (₹${perHolderMonthly.toLocaleString('en-IN')}/mo per holder) at 7.4% sovereign yield. Zero TDS deducted by post office!`
      : `SINGLE POMIS (Max ₹9L): Earn guaranteed ₹${monthlyPayout.toLocaleString('en-IN')}/month at 7.4% sovereign yield with 100% sovereign capital safety.`,
  };
}
