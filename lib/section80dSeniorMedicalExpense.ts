/**
 * Feature 249: Section 80D Senior Citizen Medical Expenditure ₹50,000 Deduction (No Health Insurance Shield)
 * Reference: Section 80D(2)(c) & (d), Section 80D(2B) of Income Tax Act 1961.
 */

export interface SeniorMedicalExpenseInput {
  isSelfOrSpouseSeniorCitizen: boolean; // Age >= 60
  hasHealthInsuranceForSelfOrSpouse: boolean; // If yes, Section 80D(2)(c) medical expense disallowed
  medicalExpensesSelfOrSpouseNonCash: number; // Doctor bills, hospital, medicines paid via banking/card

  areParentsSeniorCitizens: boolean; // Age >= 60
  hasHealthInsuranceForParents: boolean; // If yes, Section 80D(2)(d) medical expense disallowed
  medicalExpensesParentsNonCash: number;

  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface SeniorMedicalExpenseResult {
  isEligibleUnderRegime: boolean;
  selfSpouseApprovedDeduction: number;
  selfSpouseMaxCap: number; // ₹50,000
  parentsApprovedDeduction: number;
  parentsMaxCap: number; // ₹50,000
  totalSection80dMedicalDeduction: number;
  maxCombinedDeductionPossible: number; // Up to ₹1,00,000
  taxSavedEstimate: number;
  statutoryInsuranceConflictDetected: boolean;
  complianceGuidance: string;
}

const SENIOR_MEDICAL_CAP = 50000; // ₹50k per bucket

export function calculateSeniorMedicalExpenseDeduction(
  input: SeniorMedicalExpenseInput
): SeniorMedicalExpenseResult {
  const {
    isSelfOrSpouseSeniorCitizen,
    hasHealthInsuranceForSelfOrSpouse,
    medicalExpensesSelfOrSpouseNonCash,
    areParentsSeniorCitizens,
    hasHealthInsuranceForParents,
    medicalExpensesParentsNonCash,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  if (taxRegime === "NEW_TAX_REGIME") {
    return {
      isEligibleUnderRegime: false,
      selfSpouseApprovedDeduction: 0,
      selfSpouseMaxCap: SENIOR_MEDICAL_CAP,
      parentsApprovedDeduction: 0,
      parentsMaxCap: SENIOR_MEDICAL_CAP,
      totalSection80dMedicalDeduction: 0,
      maxCombinedDeductionPossible: 0,
      taxSavedEstimate: 0,
      statutoryInsuranceConflictDetected: false,
      complianceGuidance:
        "New Tax Regime (Section 115BAC) active: Section 80D medical expenditure deductions are barred.",
    };
  }

  let selfApproved = 0;
  let selfConflict = false;
  if (isSelfOrSpouseSeniorCitizen) {
    if (!hasHealthInsuranceForSelfOrSpouse) {
      selfApproved = Math.min(medicalExpensesSelfOrSpouseNonCash, SENIOR_MEDICAL_CAP);
    } else {
      selfConflict = true;
    }
  }

  let parentsApproved = 0;
  let parentsConflict = false;
  if (areParentsSeniorCitizens) {
    if (!hasHealthInsuranceForParents) {
      parentsApproved = Math.min(medicalExpensesParentsNonCash, SENIOR_MEDICAL_CAP);
    } else {
      parentsConflict = true;
    }
  }

  const combinedDeduction = selfApproved + parentsApproved;
  const taxSaved = Math.round(combinedDeduction * ((taxpayerSlabRatePercent * 1.04) / 100));

  let guidance = "";
  if (selfConflict || parentsConflict) {
    guidance =
      "Statutory Proviso Rule: Section 80D(2)(c)/(d) medical expenditure can ONLY be claimed for senior citizens who are NOT covered by health insurance. For insured seniors, health insurance premium must be claimed instead.";
  } else {
    guidance = `Senior Medical Shield Active: ₹${combinedDeduction.toLocaleString()} deducted for non-insured senior medical expenses paid via digital/banking modes (Tax Saved: ₹${taxSaved.toLocaleString()}).`;
  }

  return {
    isEligibleUnderRegime: true,
    selfSpouseApprovedDeduction: selfApproved,
    selfSpouseMaxCap: isSelfOrSpouseSeniorCitizen ? SENIOR_MEDICAL_CAP : 0,
    parentsApprovedDeduction: parentsApproved,
    parentsMaxCap: areParentsSeniorCitizens ? SENIOR_MEDICAL_CAP : 0,
    totalSection80dMedicalDeduction: combinedDeduction,
    maxCombinedDeductionPossible:
      (isSelfOrSpouseSeniorCitizen ? SENIOR_MEDICAL_CAP : 0) +
      (areParentsSeniorCitizens ? SENIOR_MEDICAL_CAP : 0),
    taxSavedEstimate: taxSaved,
    statutoryInsuranceConflictDetected: selfConflict || parentsConflict,
    complianceGuidance: guidance,
  };
}

