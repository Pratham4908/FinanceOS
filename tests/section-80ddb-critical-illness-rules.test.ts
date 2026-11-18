import {
  calculateSection80ddbDeduction,
  SEC_80DDB_NON_SENIOR_CAP,
  SEC_80DDB_SENIOR_CAP,
} from "../lib/section80ddbCriticalIllnessRules";

describe("Feature 306: Section 80DDB Critical Illness Medical Deduction Rules", () => {
  it("should calculate ₹1,00,000 deduction for senior citizen patient reduced by insurance claim", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 68,
      isPatientResident: true,
      actualMedicalExpenditurePaid: 150000,
      insuranceClaimReceived: 40000,
      employerMedicalReimbursement: 0,
      hasSpecialistPrescription: true,
      isSpecifiedDiseaseUnderRule11DD: true,
    });

    expect(res.isEligibleForDeduction).toBe(true);
    expect(res.isSeniorCitizenPatient).toBe(true);
    expect(res.statutoryCeilingLimit).toBe(SEC_80DDB_SENIOR_CAP); // ₹1,00,000
    expect(res.grossEligibleExpenditure).toBe(100000);
    expect(res.netAllowableDeduction).toBe(60000); // 1,00,000 - 40,000
    expect(res.totalInsuranceAndEmployerReimbursement).toBe(40000);
  });

  it("should calculate max ₹40,000 deduction for non-senior patient", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 45,
      isPatientResident: true,
      actualMedicalExpenditurePaid: 65000,
      insuranceClaimReceived: 10000,
      employerMedicalReimbursement: 0,
      hasSpecialistPrescription: true,
      isSpecifiedDiseaseUnderRule11DD: true,
    });

    expect(res.isEligibleForDeduction).toBe(true);
    expect(res.isSeniorCitizenPatient).toBe(false);
    expect(res.statutoryCeilingLimit).toBe(SEC_80DDB_NON_SENIOR_CAP); // ₹40,000
    expect(res.grossEligibleExpenditure).toBe(40000);
    expect(res.netAllowableDeduction).toBe(30000); // 40,000 - 10,000
  });

  it("should deny deduction if disease is not listed under Rule 11DD", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 50,
      isPatientResident: true,
      actualMedicalExpenditurePaid: 50000,
      insuranceClaimReceived: 0,
      employerMedicalReimbursement: 0,
      hasSpecialistPrescription: true,
      isSpecifiedDiseaseUnderRule11DD: false,
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.netAllowableDeduction).toBe(0);
    expect(res.disqualificationReasons.some((r) => r.includes("Rule 11DD"))).toBe(true);
  });

  it("should deny deduction if specialist prescription is missing", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 72,
      isPatientResident: true,
      actualMedicalExpenditurePaid: 80000,
      insuranceClaimReceived: 0,
      employerMedicalReimbursement: 0,
      hasSpecialistPrescription: false, // missing
      isSpecifiedDiseaseUnderRule11DD: true,
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("specialist doctor"))).toBe(true);
  });
});

