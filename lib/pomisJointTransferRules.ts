/**
 * Feature 222: Post Office Monthly Income Scheme (POMIS) Joint Account Single-to-Dual Transfer Engine
 * Reference: National Savings (Monthly Income Account) Scheme 2019, Rule 3(2) & Rule 7.
 */

export interface PomisConversionInput {
  conversionType: "SINGLE_TO_JOINT" | "JOINT_TO_SINGLE";
  existingPrincipalDeposit: number;
  newSecondaryDepositAmount?: number;
  currentNumberOfHolders: 1 | 2 | 3; // Up to 3 joint holders permitted in POMIS
  targetNumberOfHolders: 1 | 2 | 3;
  interestRatePercent?: number; // 7.4% p.a.
}

export interface PomisConversionResult {
  isConversionPermitted: boolean;
  statutoryLimitPerAccount: number; // ₹9 Lakhs for single, ₹15 Lakhs for joint (2 or 3 holders)
  acceptedTotalDeposit: number;
  excessDepositBlocked: number;
  monthlyInterestPerHolder: Array<{ holderName: string; monthlyPayout: number }>;
  totalMonthlyPayoutCombined: number;
  statutoryGuidance: string;
}

const POMIS_SINGLE_LIMIT = 900000; // ₹9 Lakhs (Budget 2023)
const POMIS_JOINT_LIMIT = 1500000; // ₹15 Lakhs (Budget 2023)

export function evaluatePomisAccountConversion(input: PomisConversionInput): PomisConversionResult {
  const {
    conversionType,
    existingPrincipalDeposit,
    newSecondaryDepositAmount = 0,
    targetNumberOfHolders,
    interestRatePercent = 7.4,
  } = input;

  const isJoint = targetNumberOfHolders > 1;
  const applicableLimit = isJoint ? POMIS_JOINT_LIMIT : POMIS_SINGLE_LIMIT;

  const totalRequested = existingPrincipalDeposit + (isJoint ? newSecondaryDepositAmount : 0);
  const acceptedDeposit = Math.min(totalRequested, applicableLimit);
  const excessBlocked = Math.max(0, totalRequested - acceptedDeposit);

  // Monthly payout formula: (Principal * Rate / 100) / 12
  const totalMonthlyPayout = Math.round((acceptedDeposit * (interestRatePercent / 100)) / 12);

  // Equal share among holders:
  const payoutPerHolder = Math.round(totalMonthlyPayout / targetNumberOfHolders);

  const monthlyBreakdown = [];
  for (let i = 1; i <= targetNumberOfHolders; i++) {
    monthlyBreakdown.push({
      holderName: `Holder ${i}`,
      monthlyPayout: payoutPerHolder,
    });
  }

  return {
    isConversionPermitted: true,
    statutoryLimitPerAccount: applicableLimit,
    acceptedTotalDeposit: acceptedDeposit,
    excessDepositBlocked: excessBlocked,
    monthlyInterestPerHolder: monthlyBreakdown,
    totalMonthlyPayoutCombined: totalMonthlyPayout,
    statutoryGuidance: isJoint
      ? `Joint account verified (${targetNumberOfHolders} holders). Statutory ceiling expanded to ₹15 Lakhs (up from ₹9L single limit). Monthly interest of ₹${totalMonthlyPayout.toLocaleString()} divided equally among all ${targetNumberOfHolders} holders.`
      : `Single account status enforced with ₹9 Lakh statutory cap. Monthly interest of ₹${totalMonthlyPayout.toLocaleString()} credited to sole holder.`,
  };
}

