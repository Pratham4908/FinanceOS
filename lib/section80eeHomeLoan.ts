export interface Section80eeInput {
  actualAnnualInterestPaidInr: number;
  homeLoanSanctionDateIso?: string; // Must be between 01-Apr-2016 and 31-Mar-2017
  loanSanctionAmountInr: number; // <= ₹35 Lakhs
  propertyValueInr: number; // <= ₹50 Lakhs
  ownsAnyOtherResidentialHouse: boolean; // Must be false for first-time buyer
  section24bInterestClaimedInr?: number; // Up to ₹2,00,000 claimed under Sec 24(b)
  taxSlabRatePct?: number; // e.g. 30%
}

export interface Section80eeReport {
  isEligible: boolean;
  disqualificationReason?: string;
  eligible80eeDeductionInr: number; // Max ₹50,000
  section24bInterestDeductionInr: number; // Max ₹2,00,000
  totalHomeLoanInterestShieldInr: number; // Sec 24(b) + Sec 80EE (up to ₹2.5 Lakhs!)
  annualTaxSavedInr: number;
  statutoryGuidance: string;
}

export const SECTION_80EE_MAX_DEDUCTION_INR = 50000;
export const SECTION_80EE_MAX_LOAN_INR = 3500000;
export const SECTION_80EE_MAX_PROPERTY_VALUE_INR = 5000000;
export const SECTION_24B_MAX_DEDUCTION_INR = 200000;

/**
 * Calculates Section 80EE First-Time Home Buyer additional ₹50,000 interest deduction.
 * This deduction operates over and above the ₹2,00,000 limit of Section 24(b).
 */
export function calculateSection80eeDeduction(input: Section80eeInput): Section80eeReport {
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const actualInterest = Math.max(0, input.actualAnnualInterestPaidInr);

  // Check eligibility criteria
  if (input.ownsAnyOtherResidentialHouse) {
    return {
      isEligible: false,
      disqualificationReason: 'Taxpayer owns another residential house property on date of loan sanction.',
      eligible80eeDeductionInr: 0,
      section24bInterestDeductionInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      totalHomeLoanInterestShieldInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      annualTaxSavedInr: Math.round(Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest) * slabRate),
      statutoryGuidance: 'Section 80EE is strictly reserved for first-time home buyers owning no other properties.',
    };
  }

  if (input.loanSanctionAmountInr > SECTION_80EE_MAX_LOAN_INR) {
    return {
      isEligible: false,
      disqualificationReason: `Loan amount of ₹${input.loanSanctionAmountInr.toLocaleString('en-IN')} exceeds the Section 80EE statutory cap of ₹35,00,000.`,
      eligible80eeDeductionInr: 0,
      section24bInterestDeductionInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      totalHomeLoanInterestShieldInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      annualTaxSavedInr: Math.round(Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest) * slabRate),
      statutoryGuidance: 'Home loan must not exceed ₹35 Lakhs for Section 80EE.',
    };
  }

  if (input.propertyValueInr > SECTION_80EE_MAX_PROPERTY_VALUE_INR) {
    return {
      isEligible: false,
      disqualificationReason: `Property value of ₹${input.propertyValueInr.toLocaleString('en-IN')} exceeds the ₹50,00,000 limit.`,
      eligible80eeDeductionInr: 0,
      section24bInterestDeductionInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      totalHomeLoanInterestShieldInr: Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest),
      annualTaxSavedInr: Math.round(Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest) * slabRate),
      statutoryGuidance: 'Property value must not exceed ₹50 Lakhs for Section 80EE.',
    };
  }

  // First claim Section 24(b) up to ₹2,00,000
  const claimed24b = input.section24bInterestClaimedInr ?? Math.min(SECTION_24B_MAX_DEDUCTION_INR, actualInterest);
  const remainingInterest = Math.max(0, actualInterest - claimed24b);

  // Then claim Section 80EE up to ₹50,000 on the balance
  const eligible80ee = Math.min(SECTION_80EE_MAX_DEDUCTION_INR, remainingInterest);
  const totalShield = claimed24b + eligible80ee;
  const taxSaved = Math.round(totalShield * slabRate);

  return {
    isEligible: true,
    eligible80eeDeductionInr: eligible80ee,
    section24bInterestDeductionInr: claimed24b,
    totalHomeLoanInterestShieldInr: totalShield,
    annualTaxSavedInr: taxSaved,
    statutoryGuidance: `Successfully claimed ₹${eligible80ee.toLocaleString('en-IN')} under Section 80EE above Section 24(b), providing total interest deduction of ₹${totalShield.toLocaleString('en-IN')}.`,
  };
}

