/**
 * Feature 202: Public Provident Fund (PPF) Minor Account Clubbing & Guardian ₹1.5 Lakh Ceiling
 * Reference: Public Provident Fund Scheme 2019, Rule 3(1), Department of Economic Affairs / Post Office.
 */

export interface PpfGuardianDepositInput {
  guardianSelfDepositAmount: number;
  minorAccountDepositAmount: number;
  secondMinorDepositAmount?: number;
}

export interface PpfGuardianDepositResult {
  combinedTotalDeposit: number;
  statutoryCombinedCeiling: number; // ₹1,50,000 combined maximum
  isCeilingBreached: boolean;
  eligibleDeductionSection80C: number;
  excessDepositTreatedAsIrregular: number;
  interestEarnedOnEligiblePortion: number; // 7.1% p.a.
  interestEarnedOnExcessPortion: number; // Strictly 0.0% (Rule 3(1) irregular deposit earns no interest!)
  irregularityResolutionAction: string;
}

const PPF_STATUTORY_ANNUAL_CEILING = 150000; // ₹1.5 Lakhs combined

export function evaluatePpfGuardianCombinedLimit(
  input: PpfGuardianDepositInput
): PpfGuardianDepositResult {
  const {
    guardianSelfDepositAmount,
    minorAccountDepositAmount,
    secondMinorDepositAmount = 0,
  } = input;

  const totalCombined = guardianSelfDepositAmount + minorAccountDepositAmount + secondMinorDepositAmount;
  const isBreached = totalCombined > PPF_STATUTORY_ANNUAL_CEILING;

  const eligibleDeposit = Math.min(totalCombined, PPF_STATUTORY_ANNUAL_CEILING);
  const excessDeposit = Math.max(0, totalCombined - PPF_STATUTORY_ANNUAL_CEILING);

  // Interest rate: 7.1% p.a.
  const eligibleInterest = Math.round(eligibleDeposit * 0.071);
  const excessInterest = 0; // Strictly 0% as per PPF Rules 2019

  return {
    combinedTotalDeposit: totalCombined,
    statutoryCombinedCeiling: PPF_STATUTORY_ANNUAL_CEILING,
    isCeilingBreached: isBreached,
    eligibleDeductionSection80C: eligibleDeposit,
    excessDepositTreatedAsIrregular: excessDeposit,
    interestEarnedOnEligiblePortion: eligibleInterest,
    interestEarnedOnExcessPortion: excessInterest,
    irregularityResolutionAction: isBreached
      ? `Excess deposit of ₹${excessDeposit.toLocaleString()} violates PPF Rule 3(1). Under Finance Ministry guidelines, the excess deposit in the minor account earns 0% interest and will be refunded without any tax benefits.`
      : "Combined guardian + minor deposits are fully compliant within ₹1,50,000 statutory limit. Earns full 7.1% tax-free interest.",
  };
}
