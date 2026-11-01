export interface PreventiveCheckupInput {
  actualCheckupExpenseInr: number;
  healthInsurancePremiumSelfInr?: number;
  isSeniorCitizen?: boolean; // Self/Spouse is >= 60 yrs
  parentsCheckupExpenseInr?: number;
  parentsPremiumInr?: number;
  parentsAreSeniors?: boolean;
  taxSlabRatePct?: number; // e.g. 30%
}

export interface PreventiveCheckupReport {
  eligibleSelfCheckupInr: number;
  eligibleParentsCheckupInr: number;
  totalCheckupDeductionInr: number; // Max ₹5,000 cumulative across all family members
  cashPaymentAllowed: boolean; // Yes, preventive checkups allow cash payments!
  taxSavedInr: number;
  unclaimedBenefitInr: number;
  advisory: string;
}

export const MAX_PREVENTIVE_CHECKUP_INR = 5000;

/**
 * Calculates Section 80D Preventive Health Check-up deduction.
 * Note: Under Sec 80D(2)(a)/(b), ₹5,000 is an aggregate cap across self, family, and parents,
 * and CAN BE PAID IN CASH (unlike insurance premiums which must be non-cash).
 */
export function calculatePreventiveCheckup80D(input: PreventiveCheckupInput): PreventiveCheckupReport {
  const actualSelfCheckup = Math.max(0, input.actualCheckupExpenseInr);
  const actualParentsCheckup = Math.max(0, input.parentsCheckupExpenseInr ?? 0);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const selfLimit = input.isSeniorCitizen ? 50000 : 25000;
  const selfPremium = Math.max(0, input.healthInsurancePremiumSelfInr ?? 0);
  const selfHeadroom = Math.max(0, selfLimit - selfPremium);

  const parentsLimit = input.parentsAreSeniors ?? true ? 50000 : 25000;
  const parentsPremium = Math.max(0, input.parentsCheckupExpenseInr ?? 0);
  const parentsHeadroom = Math.max(0, parentsLimit - parentsPremium);

  // The overall sub-limit for preventive checkup is strictly ₹5,000 combined
  const totalAttemptedCheckup = actualSelfCheckup + actualParentsCheckup;
  const allowableCheckup = Math.min(MAX_PREVENTIVE_CHECKUP_INR, totalAttemptedCheckup);

  // Check how much fits into available overall 80D headroom
  const totalHeadroom = selfHeadroom + parentsHeadroom;
  const effectiveDeduction = Math.min(allowableCheckup, totalHeadroom);

  const eligibleSelf = Math.min(actualSelfCheckup, effectiveDeduction);
  const eligibleParents = Math.min(actualParentsCheckup, effectiveDeduction - eligibleSelf);

  const taxSaved = Math.round(effectiveDeduction * slabRate);
  const unclaimed = Math.max(0, MAX_PREVENTIVE_CHECKUP_INR - effectiveDeduction);

  return {
    eligibleSelfCheckupInr: eligibleSelf,
    eligibleParentsCheckupInr: eligibleParents,
    totalCheckupDeductionInr: effectiveDeduction,
    cashPaymentAllowed: true,
    taxSavedInr: taxSaved,
    unclaimedBenefitInr: unclaimed,
    advisory:
      effectiveDeduction > 0
        ? `Claimed ₹${effectiveDeduction.toLocaleString('en-IN')} under Section 80D. Cash payment receipt is legally valid!`
        : `You have ₹5,000 available quota for annual health tests/blood work. Cash payment accepted under IT Act!`,
  };
}

