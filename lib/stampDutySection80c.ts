export interface StampDutyInput {
  stampDutyPaidInr: number;
  registrationChargesPaidInr: number;
  otherTransferExpensesInr?: number;
  isResidentialProperty: boolean; // Commercial is strictly barred
  isUnderConstructionWithoutPossession: boolean; // Deduction allowed only when possession/ownership is executed
  existingSection80cUtilizedInr?: number; // EPF, PPF, ELSS, Life Insurance already used
  taxSlabRatePct?: number; // e.g. 30%
}

export interface StampDutyReport {
  totalTransferExpenseInr: number;
  isEligibleUnder80c: boolean;
  disqualificationReason?: string;
  eligible80cDeductionInr: number; // Max ₹1,50,000 available headroom
  remainingSection80cHeadroomInr: number;
  taxSavedInr: number;
  lockInWarning: string;
}

export const SECTION_80C_MAX_CAP = 150000;

/**
 * Calculates Section 80C(2)(xviii) deduction for Stamp Duty and Registration Fees.
 */
export function calculateStampDuty80C(input: StampDutyInput): StampDutyReport {
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const totalExpense =
    Math.max(0, input.stampDutyPaidInr) +
    Math.max(0, input.registrationChargesPaidInr) +
    Math.max(0, input.otherTransferExpensesInr ?? 0);

  if (!input.isResidentialProperty) {
    return {
      totalTransferExpenseInr: totalExpense,
      isEligibleUnder80c: false,
      disqualificationReason: 'Section 80C(2)(xviii) strictly applies only to residential house properties, not commercial assets or vacant plots.',
      eligible80cDeductionInr: 0,
      remainingSection80cHeadroomInr: Math.max(0, SECTION_80C_MAX_CAP - (input.existingSection80cUtilizedInr ?? 0)),
      taxSavedInr: 0,
      lockInWarning: 'N/A',
    };
  }

  if (input.isUnderConstructionWithoutPossession) {
    return {
      totalTransferExpenseInr: totalExpense,
      isEligibleUnder80c: false,
      disqualificationReason: 'Deduction cannot be claimed while house is under construction. Possession and title transfer must be complete in the financial year of claim.',
      eligible80cDeductionInr: 0,
      remainingSection80cHeadroomInr: Math.max(0, SECTION_80C_MAX_CAP - (input.existingSection80cUtilizedInr ?? 0)),
      taxSavedInr: 0,
      lockInWarning: 'N/A',
    };
  }

  const alreadyUsed80c = Math.min(SECTION_80C_MAX_CAP, Math.max(0, input.existingSection80cUtilizedInr ?? 0));
  const availableHeadroom = Math.max(0, SECTION_80C_MAX_CAP - alreadyUsed80c);

  const eligibleDeduction = Math.min(totalExpense, availableHeadroom);
  const remainingHeadroom = Math.max(0, availableHeadroom - eligibleDeduction);
  const taxSaved = Math.round(eligibleDeduction * slabRate);

  return {
    totalTransferExpenseInr: totalExpense,
    isEligibleUnder80c: true,
    eligible80cDeductionInr: eligibleDeduction,
    remainingSection80cHeadroomInr: remainingHeadroom,
    taxSavedInr: taxSaved,
    lockInWarning: 'Statutory 5-Year Lock-In: If the property is sold before 5 years from end of FY of possession, this deduction will be reversed and taxed as income under Section 80C(5)!',
  };
}

