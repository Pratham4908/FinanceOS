/**
 * Feature 258: Sukanya Samriddhi Yojana (SSY) Higher Education 50% Premature Withdrawal Rule
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 8; Ministry of Finance Notification G.S.R. 914(E).
 */

export interface SsyHigherEducationInput {
  girlChildAge: number; // e.g. 18
  hasPassedClass10: boolean;
  balanceAtEndOfPrecedingFy: number; // e.g. ₹12,00,000
  actualCollegeAdmissionFeeRequired: number; // e.g. ₹4,00,000
  hasConfirmedAdmissionOfferOrFeeSlip: boolean;
  withdrawalMode: 'LUMP_SUM' | 'FIVE_ANNUAL_INSTALLMENTS';
}

export interface SsyHigherEducationResult {
  isEligibleForWithdrawal: boolean;
  statutoryMax50PercentCap: number; // 50% of preceding FY balance
  actualPermissibleWithdrawal: number; // Min of 50% balance or fee required
  payoutSchedule: { installmentNumber: number; installmentAmount: number }[];
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

export function evaluateSsyHigherEducationWithdrawal(
  input: SsyHigherEducationInput
): SsyHigherEducationResult {
  const {
    girlChildAge,
    hasPassedClass10,
    balanceAtEndOfPrecedingFy,
    actualCollegeAdmissionFeeRequired,
    hasConfirmedAdmissionOfferOrFeeSlip,
    withdrawalMode,
  } = input;

  const ageOrEducationQualified = girlChildAge >= 18 || hasPassedClass10;

  if (!ageOrEducationQualified) {
    return {
      isEligibleForWithdrawal: false,
      statutoryMax50PercentCap: 0,
      actualPermissibleWithdrawal: 0,
      payoutSchedule: [],
      ineligibilityReason:
        'Girl child has not yet attained 18 years of age or passed Class 10. Rule 8(1) requires either milestone to activate higher education withdrawal.',
      complianceGuidance:
        'Premature withdrawal locked until the girl child reaches age 18 or clears 10th standard matriculation.',
    };
  }

  if (!hasConfirmedAdmissionOfferOrFeeSlip) {
    return {
      isEligibleForWithdrawal: false,
      statutoryMax50PercentCap: 0,
      actualPermissibleWithdrawal: 0,
      payoutSchedule: [],
      ineligibilityReason:
        'Statutory documentary evidence missing. Rule 8(2) mandates a confirmed admission offer letter and official fee slip from an educational institution.',
      complianceGuidance:
        'Submit the college admission fee voucher/offer letter to Post Office / Bank branch to claim education withdrawal.',
    };
  }

  const statutoryCap50Pct = Math.round(balanceAtEndOfPrecedingFy * 0.5);
  const permissibleAmount = Math.min(statutoryCap50Pct, actualCollegeAdmissionFeeRequired);

  const schedule: { installmentNumber: number; installmentAmount: number }[] = [];
  if (withdrawalMode === 'LUMP_SUM') {
    schedule.push({ installmentNumber: 1, installmentAmount: permissibleAmount });
  } else {
    const installment = Math.round(permissibleAmount / 5);
    for (let i = 1; i <= 5; i++) {
      schedule.push({
        installmentNumber: i,
        installmentAmount: i === 5 ? permissibleAmount - installment * 4 : installment,
      });
    }
  }

  return {
    isEligibleForWithdrawal: true,
    statutoryMax50PercentCap: statutoryCap50Pct,
    actualPermissibleWithdrawal: permissibleAmount,
    payoutSchedule: schedule,
    ineligibilityReason: null,
    complianceGuidance: `Rule 8 Higher Education Withdrawal Approved: Permissible payout of ₹${permissibleAmount.toLocaleString()} (capped at lesser of 50% preceding FY balance ₹${statutoryCap50Pct.toLocaleString()} or actual fee requirement ₹${actualCollegeAdmissionFeeRequired.toLocaleString()}). Retains EEE tax-exempt status under Section 10(11A).`,
  };
}

