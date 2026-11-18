/**
 * Feature 306: Section 80DDB Specified Critical Illness Medical Treatment Deduction
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 80DDB of the Income-tax Act, 1961 and Rule 11DD.
 * - Eligible Persons: Resident Individuals and HUFs.
 * - Beneficiary of Treatment: Self or wholly dependent spouse, children, parents, brothers, or sisters.
 * - Qualifying Diseases (Rule 11DD):
 *   - Neurological diseases (Dementia, Dystonia Musculorum Deformans, Motor Neuron Disease, Ataxia, Parkinson's, Chorea, Hemiballismus, Aphasia) with disability >= 50%
 *   - Malignant Cancers
 *   - Full Blown Acquired Immuno-Deficiency Syndrome (AIDS)
 *   - Chronic Renal Failure
 *   - Hematological disorders (Hemophilia, Thalassaemia)
 * - Quantum of Deduction:
 *   - Non-Senior Citizen (Age < 60): Actual medical expenses paid or ₹40,000, whichever is less.
 *   - Senior Citizen (Age >= 60): Actual medical expenses paid or ₹1,00,000, whichever is less.
 * - Reduction for Insurance Claim / Employer Reimbursement:
 *   - The allowable deduction under Section 80DDB is reduced by ANY sum received from an insurance
 *     company or reimbursed by an employer for the medical treatment of the patient!
 * - Compliance: Prescription in Form 10-I from a specialist (Oncologist, Neurologist, Nephrologist, Urologist, or Hematologist).
 */

export interface CriticalIllnessDeductionInput {
  patientAge: number; // to determine < 60 vs >= 60
  isPatientResident: boolean;
  actualMedicalExpenditurePaid: number;
  insuranceClaimReceived: number;
  employerMedicalReimbursement: number;
  hasSpecialistPrescription: boolean;
  isSpecifiedDiseaseUnderRule11DD: boolean;
}

export interface CriticalIllnessDeductionResult {
  isEligibleForDeduction: boolean;
  patientAge: number;
  isSeniorCitizenPatient: boolean;
  statutoryCeilingLimit: number;
  grossEligibleExpenditure: number;
  totalInsuranceAndEmployerReimbursement: number;
  netAllowableDeduction: number;
  unshieldedExpense: number;
  disqualificationReasons: string[];
  statutoryGuidelines: string[];
}

export const SEC_80DDB_NON_SENIOR_CAP = 40000; // ₹40,000
export const SEC_80DDB_SENIOR_CAP = 100000; // ₹1,00,000

export function calculateSection80ddbDeduction(
  input: CriticalIllnessDeductionInput
): CriticalIllnessDeductionResult {
  const {
    patientAge,
    isPatientResident,
    actualMedicalExpenditurePaid,
    insuranceClaimReceived,
    employerMedicalReimbursement,
    hasSpecialistPrescription,
    isSpecifiedDiseaseUnderRule11DD,
  } = input;

  const disqualificationReasons: string[] = [];
  const statutoryGuidelines: string[] = [];

  if (!isPatientResident) {
    disqualificationReasons.push(
      "Section 80DDB is strictly restricted to Resident individuals and HUFs."
    );
  }

  if (!isSpecifiedDiseaseUnderRule11DD) {
    disqualificationReasons.push(
      "Ailment must be one of the specified critical illnesses under Rule 11DD (Cancer, Renal failure, Neurological, etc.)."
    );
  }

  if (!hasSpecialistPrescription) {
    disqualificationReasons.push(
      "Mandatory requirement: Prescription from a specialist doctor (Oncologist, Neurologist, etc.) in Form 10-I is required."
    );
  }

  const isSenior = patientAge >= 60;
  const statutoryCeiling = isSenior ? SEC_80DDB_SENIOR_CAP : SEC_80DDB_NON_SENIOR_CAP;

  const expense = Math.max(0, actualMedicalExpenditurePaid);
  const reimbursement =
    Math.max(0, insuranceClaimReceived) + Math.max(0, employerMedicalReimbursement);

  if (disqualificationReasons.length > 0) {
    return {
      isEligibleForDeduction: false,
      patientAge,
      isSeniorCitizenPatient: isSenior,
      statutoryCeilingLimit: statutoryCeiling,
      grossEligibleExpenditure: 0,
      totalInsuranceAndEmployerReimbursement: reimbursement,
      netAllowableDeduction: 0,
      unshieldedExpense: expense,
      disqualificationReasons,
      statutoryGuidelines: ["Deduction denied due to missing statutory criteria."],
    };
  }

  // Statutory formula: min(actual_expense, statutory_ceiling) - insurance/employer_reimbursement
  const cappedExpense = Math.min(expense, statutoryCeiling);
  const netAllowable = Math.max(0, cappedExpense - reimbursement);
  const unshielded = Math.max(0, expense - netAllowable - reimbursement);

  statutoryGuidelines.push(
    `Patient classified as ${isSenior ? "Senior Citizen (Age 60+)" : "Non-Senior (Age < 60)"}. Statutory cap: ₹${statutoryCeiling.toLocaleString(
      "en-IN"
    )}.`
  );
  statutoryGuidelines.push(
    `Actual expense of ₹${expense.toLocaleString("en-IN")} capped at statutory limit of ₹${cappedExpense.toLocaleString(
      "en-IN"
    )}.`
  );
  if (reimbursement > 0) {
    statutoryGuidelines.push(
      `Reduced by ₹${reimbursement.toLocaleString(
        "en-IN"
      )} received from insurance/employer reimbursement.`
    );
  }
  statutoryGuidelines.push(
    `Final Section 80DDB tax deduction allowed: ₹${netAllowable.toLocaleString("en-IN")}.`
  );

  return {
    isEligibleForDeduction: true,
    patientAge,
    isSeniorCitizenPatient: isSenior,
    statutoryCeilingLimit: statutoryCeiling,
    grossEligibleExpenditure: cappedExpense,
    totalInsuranceAndEmployerReimbursement: reimbursement,
    netAllowableDeduction: netAllowable,
    unshieldedExpense: unshielded,
    disqualificationReasons: [],
    statutoryGuidelines,
  };
}

