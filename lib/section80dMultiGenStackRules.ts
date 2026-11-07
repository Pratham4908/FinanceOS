/**
 * Feature 269: Section 80D Multi-Generational Health Insurance Premium Stack (Max ₹1,00,000)
 * Reference: Section 80D of Income Tax Act 1961, Finance Act amendments.
 */

export interface MultiGen80dInput {
  isSelfOrSpouseSeniorCitizen: boolean; // Age 60+
  selfSpouseChildrenHealthInsurancePremium: number; // Non-cash payment
  selfPreventiveCheckupExpense: number; // Can be cash (max ₹5,000 combined)
  selfSeniorDirectMedicalExpenseNoInsurance?: number; // Up to ₹50,000 if no insurance

  areParentsSeniorCitizens: boolean; // Age 60+
  parentsHealthInsurancePremium: number; // Non-cash payment
  parentsPreventiveCheckupExpense: number; // Can be cash
  parentsSeniorDirectMedicalExpenseNoInsurance?: number; // Up to ₹50,000 if no insurance

  taxRegime: 'OLD_TAX_REGIME' | 'NEW_TAX_REGIME'; // 80D only available in Old Tax Regime
}

export interface MultiGen80dResult {
  isEligibleUnderRegime: boolean;
  familyCategoryStatutoryCap: number; // ₹25,000 or ₹50,000
  familyApprovedDeduction: number;
  parentsCategoryStatutoryCap: number; // ₹25,000 or ₹50,000
  parentsApprovedDeduction: number;
  preventiveCheckupAllowedCombined: number; // Max ₹5,000
  totalSection80dDeduction: number; // Max ₹1,00,000
  maximumPossibleTheoreticalCap: number;
  taxSavedEstimateAt30Pct: number;
  complianceGuidance: string;
}

const PREVENTIVE_CHECKUP_MAX_CAP = 5000; // ₹5,000 combined

export function calculateMultiGen80dStack(input: MultiGen80dInput): MultiGen80dResult {
  const {
    isSelfOrSpouseSeniorCitizen,
    selfSpouseChildrenHealthInsurancePremium,
    selfPreventiveCheckupExpense,
    selfSeniorDirectMedicalExpenseNoInsurance = 0,
    areParentsSeniorCitizens,
    parentsHealthInsurancePremium,
    parentsPreventiveCheckupExpense,
    parentsSeniorDirectMedicalExpenseNoInsurance = 0,
    taxRegime,
  } = input;

  if (taxRegime === 'NEW_TAX_REGIME') {
    return {
      isEligibleUnderRegime: false,
      familyCategoryStatutoryCap: 0,
      familyApprovedDeduction: 0,
      parentsCategoryStatutoryCap: 0,
      parentsApprovedDeduction: 0,
      preventiveCheckupAllowedCombined: 0,
      totalSection80dDeduction: 0,
      maximumPossibleTheoreticalCap: 100000,
      taxSavedEstimateAt30Pct: 0,
      complianceGuidance:
        'Section 80D health insurance deduction is not available under the New Tax Regime (Section 115BAC).',
    };
  }

  // Preventive checkup aggregate cap: ₹5,000 max across both categories
  const selfPreventiveAllowed = Math.min(selfPreventiveCheckupExpense, PREVENTIVE_CHECKUP_MAX_CAP);
  const remainingPreventiveCap = Math.max(0, PREVENTIVE_CHECKUP_MAX_CAP - selfPreventiveAllowed);
  const parentsPreventiveAllowed = Math.min(parentsPreventiveCheckupExpense, remainingPreventiveCap);
  const totalPreventiveAllowed = selfPreventiveAllowed + parentsPreventiveAllowed;

  // Family Category (Self + Spouse + Children)
  const familyCap = isSelfOrSpouseSeniorCitizen ? 50000 : 25000;
  const familyMedicalExp = isSelfOrSpouseSeniorCitizen ? selfSeniorDirectMedicalExpenseNoInsurance : 0;
  const familyTotalClaim =
    selfSpouseChildrenHealthInsurancePremium + selfPreventiveAllowed + familyMedicalExp;
  const familyApproved = Math.min(familyTotalClaim, familyCap);

  // Parents Category
  const parentsCap = areParentsSeniorCitizens ? 50000 : 25000;
  const parentsMedicalExp = areParentsSeniorCitizens ? parentsSeniorDirectMedicalExpenseNoInsurance : 0;
  const parentsTotalClaim =
    parentsHealthInsurancePremium + parentsPreventiveAllowed + parentsMedicalExp;
  const parentsApproved = Math.min(parentsTotalClaim, parentsCap);

  const totalDeduction = familyApproved + parentsApproved;
  const taxSaved = Math.round(totalDeduction * 0.312); // 30% slab + 4% cess

  return {
    isEligibleUnderRegime: true,
    familyCategoryStatutoryCap: familyCap,
    familyApprovedDeduction: familyApproved,
    parentsCategoryStatutoryCap: parentsCap,
    parentsApprovedDeduction: parentsApproved,
    preventiveCheckupAllowedCombined: totalPreventiveAllowed,
    totalSection80dDeduction: totalDeduction,
    maximumPossibleTheoreticalCap: 100000,
    taxSavedEstimateAt30Pct: taxSaved,
    complianceGuidance: `Section 80D Multi-Gen Stack Approved: Total ₹${totalDeduction.toLocaleString()} (Family: ₹${familyApproved.toLocaleString()} / ₹${familyCap.toLocaleString()} cap; Parents: ₹${parentsApproved.toLocaleString()} / ₹${parentsCap.toLocaleString()} cap; Preventive Checkup: ₹${totalPreventiveAllowed.toLocaleString()}/₹5,000 cap). Tax saved: ₹${taxSaved.toLocaleString()}.`,
  };
}

