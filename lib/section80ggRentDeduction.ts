/**
 * Feature 261: Section 80GG House Rent Paid Deduction for Non-HRA Taxpayers (₹60,000 Cap)
 * Reference: Section 80GG of Income Tax Act 1961, Rule 2A, Form 10BA Filing.
 */

export interface Section80ggInput {
  annualRentPaid: number; // e.g. ₹2,40,000 (₹20,000/month)
  adjustedTotalIncome: number; // e.g. ₹10,00,000 (Gross total income minus capital gains & other deductions)
  receivesHouseRentAllowanceHra: boolean; // Must be false to claim 80GG
  ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied: boolean; // Must be false
  taxRegime: 'OLD_TAX_REGIME' | 'NEW_TAX_REGIME'; // 80GG only available in Old Tax Regime!
}

export interface Section80ggResult {
  isEligibleUnderSection80gg: boolean;
  statutoryMaxCapLimit: number; // ₹60,000 (₹5,000/mo)
  twentyFivePercentIncomeLimit: number; // 25% of Adjusted Total Income
  rentMinusTenPercentIncomeLimit: number; // Rent paid - 10% of ATI
  approvedSection80ggDeduction: number;
  taxSavedEstimate: number; // At 30% slab + cess
  requiresForm10baFiling: boolean;
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

const STATUTORY_MONTHLY_CAP = 5000;
const STATUTORY_ANNUAL_CAP = STATUTORY_MONTHLY_CAP * 12; // ₹60,000

export function calculateSection80ggRentDeduction(
  input: Section80ggInput
): Section80ggResult {
  const {
    annualRentPaid,
    adjustedTotalIncome,
    receivesHouseRentAllowanceHra,
    ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied,
    taxRegime,
  } = input;

  if (taxRegime === 'NEW_TAX_REGIME') {
    return {
      isEligibleUnderSection80gg: false,
      statutoryMaxCapLimit: STATUTORY_ANNUAL_CAP,
      twentyFivePercentIncomeLimit: 0,
      rentMinusTenPercentIncomeLimit: 0,
      approvedSection80ggDeduction: 0,
      taxSavedEstimate: 0,
      requiresForm10baFiling: false,
      ineligibilityReason:
        'Section 80GG deduction is not available under the New Tax Regime (Section 115BAC).',
      complianceGuidance:
        'Switch to Old Tax Regime to claim Section 80GG rent deductions if beneficial.',
    };
  }

  if (receivesHouseRentAllowanceHra) {
    return {
      isEligibleUnderSection80gg: false,
      statutoryMaxCapLimit: STATUTORY_ANNUAL_CAP,
      twentyFivePercentIncomeLimit: 0,
      rentMinusTenPercentIncomeLimit: 0,
      approvedSection80ggDeduction: 0,
      taxSavedEstimate: 0,
      requiresForm10baFiling: false,
      ineligibilityReason:
        'Assessee receives HRA as part of salary. Section 80GG is strictly prohibited if HRA is received at any point during the FY.',
      complianceGuidance:
        'Claim HRA exemption under Section 10(13A) instead of Section 80GG.',
    };
  }

  if (ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied) {
    return {
      isEligibleUnderSection80gg: false,
      statutoryMaxCapLimit: STATUTORY_ANNUAL_CAP,
      twentyFivePercentIncomeLimit: 0,
      rentMinusTenPercentIncomeLimit: 0,
      approvedSection80ggDeduction: 0,
      taxSavedEstimate: 0,
      requiresForm10baFiling: false,
      ineligibilityReason:
        'Assessee, spouse, or minor child owns a residential property at the workplace location or claims self-occupied property concession elsewhere.',
      complianceGuidance:
        'Section 80GG requires that no residential accommodation is owned in the city of residence/office.',
    };
  }

  // Calculate 3 limbs:
  // 1. ₹5,000/month = ₹60,000/year
  const limb1 = STATUTORY_ANNUAL_CAP;
  // 2. 25% of Adjusted Total Income
  const limb2 = Math.round(adjustedTotalIncome * 0.25);
  // 3. Rent paid minus 10% of Adjusted Total Income
  const tenPercentAti = Math.round(adjustedTotalIncome * 0.1);
  const limb3 = Math.max(0, annualRentPaid - tenPercentAti);

  const approvedDeduction = Math.min(limb1, limb2, limb3);
  const taxSaved = Math.round(approvedDeduction * 0.312); // 30% slab + 4% cess

  return {
    isEligibleUnderSection80gg: true,
    statutoryMaxCapLimit: STATUTORY_ANNUAL_CAP,
    twentyFivePercentIncomeLimit: limb2,
    rentMinusTenPercentIncomeLimit: limb3,
    approvedSection80ggDeduction: approvedDeduction,
    taxSavedEstimate: taxSaved,
    requiresForm10baFiling: true,
    ineligibilityReason: null,
    complianceGuidance: `Section 80GG Deduction Approved: ₹${approvedDeduction.toLocaleString()} deductible under Old Regime (Least of ₹60k cap, 25% ATI ₹${limb2.toLocaleString()}, or Rent-10% ATI ₹${limb3.toLocaleString()}). File Form 10BA on Income Tax portal before filing ITR.`,
  };
}

