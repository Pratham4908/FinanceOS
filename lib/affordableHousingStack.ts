export interface AffordableHousingStackInput {
  actualAnnualInterestPaidInr: number;
  stampDutyPropertyValueInr: number; // Must be <= ₹45 Lakhs for Section 80EEA
  isFirstTimeHomeBuyer: boolean; // Must not own any other residential house on sanction date
  carpetAreaSquareMeters?: number; // <= 60 sqm in metros or <= 90 sqm in non-metros
  taxSlabRatePct?: number; // e.g. 30%
}

export interface AffordableHousingStackReport {
  isEligibleForStack: boolean;
  actualInterestPaidInr: number;
  section24bDeductionInr: number; // Max ₹2,00,000
  section80eeaDeductionInr: number; // Max ₹1,50,000
  totalCombinedDeductionInr: number; // Max ₹3,50,000
  annualTaxSavedInr: number;
  unclaimedInterestInr: number;
  statutoryGuidance: string;
}

export const SEC_24B_MAX_CAP_INR = 200000;
export const SEC_80EEA_MAX_CAP_INR = 150000;
export const COMBINED_STACK_MAX_INR = 350000;
export const AFFORDABLE_PROPERTY_MAX_VALUE_INR = 4500000;

/**
 * Calculates Section 24(b) + Section 80EEA Affordable Housing Double-Deduction Stack (up to ₹3.5 Lakhs).
 */
export function calculateAffordableHousingStack(input: AffordableHousingStackInput): AffordableHousingStackReport {
  const interest = Math.max(0, input.actualAnnualInterestPaidInr);
  const propertyVal = input.stampDutyPropertyValueInr;
  const isFirstTime = input.isFirstTimeHomeBuyer;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const isAffordableValue = propertyVal <= AFFORDABLE_PROPERTY_MAX_VALUE_INR;
  const isEligible80eea = isFirstTime && isAffordableValue;

  // 1. Claim under Section 24(b) first (up to ₹2,00,000)
  const claimed24b = Math.min(SEC_24B_MAX_CAP_INR, interest);
  const remainingInterest = Math.max(0, interest - claimed24b);

  // 2. Claim remaining under Section 80EEA (up to ₹1,50,000)
  const claimed80eea = isEligible80eea ? Math.min(SEC_80EEA_MAX_CAP_INR, remainingInterest) : 0;

  const totalDeduction = claimed24b + claimed80eea;
  const unclaimed = Math.max(0, interest - totalDeduction);
  const taxSaved = Math.round(totalDeduction * slabRate);

  let guidance = "";
  if (isEligible80eea && claimed80eea > 0) {
    guidance = `DOUBLE-STACK ACTIVE: Claimed ₹${claimed24b.toLocaleString('en-IN')} (Sec 24b) + ₹${claimed80eea.toLocaleString('en-IN')} (Sec 80EEA) = ₹${totalDeduction.toLocaleString('en-IN')} total deduction. Tax saved: ₹${taxSaved.toLocaleString('en-IN')}!`;
  } else if (!isAffordableValue) {
    guidance = `Property value of ₹${propertyVal.toLocaleString('en-IN')} exceeds Section 80EEA affordable ceiling of ₹45,00,000. Capped at Section 24(b) ₹2,00,000 limit.`;
  } else if (!isFirstTime) {
    guidance = `Section 80EEA is disqualified: Taxpayer owned another residential house on loan sanction date.`;
  } else {
    guidance = `Section 24(b) absorbed full interest of ₹${interest.toLocaleString('en-IN')}. Zero excess to carry to Section 80EEA.`;
  }

  return {
    isEligibleForStack: isEligible80eea,
    actualInterestPaidInr: interest,
    section24bDeductionInr: claimed24b,
    section80eeaDeductionInr: claimed80eea,
    totalCombinedDeductionInr: totalDeduction,
    annualTaxSavedInr: taxSaved,
    unclaimedInterestInr: unclaimed,
    statutoryGuidance: guidance,
  };
}
