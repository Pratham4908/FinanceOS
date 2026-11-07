/**
 * Feature 223: Section 80C Stamp Duty & Registration Charges Home Loan First-Year Stack
 * Reference: Section 80C(2)(xviii) and Section 80C(5) of Income Tax Act 1961.
 */

export interface StampDuty80cInput {
  stampDutyPaidInFy: number;
  registrationFeesPaidInFy: number;
  homeLoanPrincipalRepaymentInFy: number;
  otherSection80cInvestments: number; // e.g. EPF, PPF, ELSS, Life Insurance
  isPropertyUnderConstructionOrPossessionHandedOver: "POSSESSION_OBTAINED" | "UNDER_CONSTRUCTION";
  isTransferredWithin5YearsOfPossession: boolean; // Section 80C(5) clawback trigger
}

export interface StampDuty80cResult {
  isStampDutyDeductibleInThisFy: boolean;
  totalStampDutyAndRegistrationPaid: number;
  combinedSection80cTotal: number;
  statutorySection80cCeiling: number; // ₹1,50,000
  effectiveDeductionClaimed: number;
  unutilizedLossOf80cCap: number; // Portion that exceeded ₹1.5L cap
  isClawbackTriggered: boolean;
  clawbackTaxableAmountDeemedIncome: number;
  complianceGuidance: string;
}

const SECTION_80C_CEILING = 150000; // ₹1.5 Lakhs

export function evaluateStampDutySection80c(input: StampDuty80cInput): StampDuty80cResult {
  const {
    stampDutyPaidInFy,
    registrationFeesPaidInFy,
    homeLoanPrincipalRepaymentInFy,
    otherSection80cInvestments,
    isPropertyUnderConstructionOrPossessionHandedOver,
    isTransferredWithin5YearsOfPossession,
  } = input;

  const totalStampDutyReg = stampDutyPaidInFy + registrationFeesPaidInFy;

  // Condition 1: Can ONLY be claimed in the financial year in which actual payment is made.
  // Condition 2: Under Section 80C(2)(xviii), deduction is available for residential house property for which construction/purchase is completed or possession obtained.
  const isEligibleToClaim = isPropertyUnderConstructionOrPossessionHandedOver === "POSSESSION_OBTAINED";

  const totalClaimRequested =
    (isEligibleToClaim ? totalStampDutyReg : 0) +
    (isEligibleToClaim ? homeLoanPrincipalRepaymentInFy : 0) +
    otherSection80cInvestments;

  const effectiveDeduction = Math.min(totalClaimRequested, SECTION_80C_CEILING);
  const unutilizedCap = Math.max(0, totalClaimRequested - SECTION_80C_CEILING);

  // Section 80C(5) Clawback Rule: If the house property is transferred/sold before the expiry of 5 years
  // from the end of the financial year in which possession was obtained, ALL deductions claimed
  // under Section 80C(2)(xviii) for stamp duty, registration, and principal repayment are deemed
  // as income of the taxpayer in the year of sale!
  const clawbackTriggered = isTransferredWithin5YearsOfPossession;
  const clawbackAmount = clawbackTriggered ? totalStampDutyReg + homeLoanPrincipalRepaymentInFy : 0;

  return {
    isStampDutyDeductibleInThisFy: isEligibleToClaim,
    totalStampDutyAndRegistrationPaid: totalStampDutyReg,
    combinedSection80cTotal: totalClaimRequested,
    statutorySection80cCeiling: SECTION_80C_CEILING,
    effectiveDeductionClaimed: effectiveDeduction,
    unutilizedLossOf80cCap: unutilizedCap,
    isClawbackTriggered: clawbackTriggered,
    clawbackTaxableAmountDeemedIncome: clawbackAmount,
    complianceGuidance: clawbackTriggered
      ? `CRITICAL CLAWBACK UNDER SEC 80C(5): Property transferred within 5 years of possession. Entire stamp duty, registration, and principal deduction (₹${clawbackAmount.toLocaleString()}) is clawed back as deemed taxable income!`
      : isEligibleToClaim
      ? `Stamp duty & registration fees (₹${totalStampDutyReg.toLocaleString()}) successfully stacked under Section 80C(2)(xviii) up to statutory ₹1.5L cap.`
      : "Under-construction property: Stamp duty and registration fee deductions cannot be claimed until physical possession/completion is obtained.",
  };
}

