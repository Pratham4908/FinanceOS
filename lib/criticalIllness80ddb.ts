export interface CriticalIllnessInput {
  patientAge: number; // >= 60 is Senior Citizen
  actualMedicalExpenditureInr: number; // e.g. ₹1,20,000 for specified disease (cancer, renal, etc.)
  insuranceReimbursementReceivedInr?: number; // e.g. ₹30,000
  taxSlabRatePct?: number; // 30% (+ 4% cess)
}

export interface CriticalIllness80ddbReport {
  isSeniorCitizen: boolean;
  statutoryMaxCapInr: number; // ₹1,00,000 for seniors, ₹40,000 for non-seniors
  actualExpenditureInr: number;
  insuranceReimbursementInr: number;
  netEligibleDeductionInr: number;
  taxSavedInr: number;
  complianceDocRequired: string; // Form 10-I or Specialist prescription
}

/**
 * Calculates Section 80DDB Medical Treatment Deduction for Specified Critical Diseases.
 * Under Section 80DDB:
 * - Senior Citizen: Up to ₹1,00,000
 * - Non-Senior: Up to ₹40,000
 * - Deduction = Min(Cap, Actual Expense - Insurance Reimbursement)
 */
export function calculateSection80ddb(input: CriticalIllnessInput): CriticalIllness80ddbReport {
  const isSenior = input.patientAge >= 60;
  const statutoryCap = isSenior ? 100000 : 40000;

  const actual = Math.max(0, input.actualMedicalExpenditureInr);
  const reimbursement = Math.max(0, input.insuranceReimbursementReceivedInr || 0);

  const netOutflow = Math.max(0, actual - reimbursement);
  const eligibleDeduction = Math.min(statutoryCap, netOutflow);

  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const taxSaved = Math.round(eligibleDeduction * slabRate);

  return {
    isSeniorCitizen: isSenior,
    statutoryMaxCapInr: statutoryCap,
    actualExpenditureInr: actual,
    insuranceReimbursementInr: reimbursement,
    netEligibleDeductionInr: eligibleDeduction,
    taxSavedInr: taxSaved,
    complianceDocRequired:
      "Certificate / Prescription from a specialist doctor (Oncologist, Nephrologist, Neurologist) as per Rule 11DD.",
  };
}

