/**
 * Feature 189: Section 80DDB Specified Critical Illness Deductions (₹40k / ₹1 Lakh)
 * Reference: Section 80DDB of Income Tax Act 1961, Rule 11DD of Income Tax Rules.
 */

export type CriticalIllnessType =
  | "NEUROLOGICAL_DISABILITY_OVER_40"
  | "MALIGNANT_CANCERS"
  | "FULL_BLOWN_AIDS"
  | "CHRONIC_RENAL_FAILURE"
  | "HEMATOLOGICAL_DISORDERS_HEMOPHILIA_THALASSEMIA"
  | "NON_SPECIFIED_ILLNESS";

export interface CriticalIllness80ddbInput {
  patientAge: number;
  isDependentOrSelf: boolean;
  illnessType: CriticalIllnessType;
  medicalExpensesIncurred: number;
  insuranceOrEmployerReimbursement: number;
  hasSpecialistPrescription: boolean; // Rule 11DD compliance
}

export interface CriticalIllness80ddbResult {
  isEligible: boolean;
  maxStatutoryCap: number; // ₹40,000 or ₹1,00,000 for senior citizen
  eligibleGrossDeduction: number;
  reimbursementDeducted: number;
  netSection80ddbDeduction: number;
  estimatedTaxSavedAt30Pct: number;
  statutoryReason: string;
}

export function calculateSection80ddbDeduction(
  input: CriticalIllness80ddbInput
): CriticalIllness80ddbResult {
  const {
    patientAge,
    isDependentOrSelf,
    illnessType,
    medicalExpensesIncurred,
    insuranceOrEmployerReimbursement,
    hasSpecialistPrescription,
  } = input;

  // Validation 1: Must be self or dependent (spouse, children, parents, dependent siblings)
  if (!isDependentOrSelf) {
    return {
      isEligible: false,
      maxStatutoryCap: 0,
      eligibleGrossDeduction: 0,
      reimbursementDeducted: 0,
      netSection80ddbDeduction: 0,
      estimatedTaxSavedAt30Pct: 0,
      statutoryReason: "Ineligible: Patient must be the individual taxpayer or dependent family member.",
    };
  }

  // Validation 2: Illness must be covered under Rule 11DD
  if (illnessType === "NON_SPECIFIED_ILLNESS") {
    return {
      isEligible: false,
      maxStatutoryCap: 0,
      eligibleGrossDeduction: 0,
      reimbursementDeducted: 0,
      netSection80ddbDeduction: 0,
      estimatedTaxSavedAt30Pct: 0,
      statutoryReason:
        "Ineligible: Disease is not specified under Rule 11DD of the Income Tax Rules.",
    };
  }

  // Validation 3: Specialist prescription requirement
  if (!hasSpecialistPrescription) {
    return {
      isEligible: false,
      maxStatutoryCap: 0,
      eligibleGrossDeduction: 0,
      reimbursementDeducted: 0,
      netSection80ddbDeduction: 0,
      estimatedTaxSavedAt30Pct: 0,
      statutoryReason:
        "Ineligible: Prescription from a specified government/board specialist doctor is mandatory under Rule 11DD.",
    };
  }

  // Statutory Limit: ₹1,00,000 for Senior Citizen (>= 60 years), else ₹40,000
  const isSeniorCitizen = patientAge >= 60;
  const maxStatutoryCap = isSeniorCitizen ? 100000 : 40000;

  // Deduction is lower of actual expenses or statutory cap
  const eligibleGross = Math.min(medicalExpensesIncurred, maxStatutoryCap);

  // Net deduction reduced by insurance or employer reimbursement
  const netDeduction = Math.max(0, eligibleGross - insuranceOrEmployerReimbursement);
  const taxSaved = Math.round(netDeduction * 0.312); // ~31.2% effective tax rate with 4% cess

  return {
    isEligible: true,
    maxStatutoryCap,
    eligibleGrossDeduction: eligibleGross,
    reimbursementDeducted: Math.min(eligibleGross, insuranceOrEmployerReimbursement),
    netSection80ddbDeduction: netDeduction,
    estimatedTaxSavedAt30Pct: taxSaved,
    statutoryReason: `Eligible under Section 80DDB (${isSeniorCitizen ? "Senior Citizen ₹1 Lakh limit" : "Regular ₹40k limit"}). Adjusted for insurance reimbursements.`,
  };
}
