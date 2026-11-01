import { calculateSection80ddbDeduction } from "../lib/criticalIllness80ddbRules";

describe("Section 80DDB Specified Critical Illness Deductions (Feature 189)", () => {
  it("should calculate ₹40,000 max deduction for non-senior individual without reimbursement", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 45,
      isDependentOrSelf: true,
      illnessType: "MALIGNANT_CANCERS",
      medicalExpensesIncurred: 75000,
      insuranceOrEmployerReimbursement: 0,
      hasSpecialistPrescription: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.maxStatutoryCap).toBe(40000);
    expect(res.eligibleGrossDeduction).toBe(40000);
    expect(res.netSection80ddbDeduction).toBe(40000);
  });

  it("should calculate ₹1,00,000 max deduction for senior citizen patient", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 68,
      isDependentOrSelf: true,
      illnessType: "CHRONIC_RENAL_FAILURE",
      medicalExpensesIncurred: 180000,
      insuranceOrEmployerReimbursement: 0,
      hasSpecialistPrescription: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.maxStatutoryCap).toBe(100000);
    expect(res.netSection80ddbDeduction).toBe(100000);
  });

  it("should reduce eligible deduction by insurance reimbursement amount", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 70,
      isDependentOrSelf: true,
      illnessType: "FULL_BLOWN_AIDS",
      medicalExpensesIncurred: 120000,
      insuranceOrEmployerReimbursement: 60000,
      hasSpecialistPrescription: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.maxStatutoryCap).toBe(100000);
    expect(res.eligibleGrossDeduction).toBe(100000);
    expect(res.reimbursementDeducted).toBe(60000);
    expect(res.netSection80ddbDeduction).toBe(40000); // 100000 - 60000
  });

  it("should reject claim if prescription from specialist is missing", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 50,
      isDependentOrSelf: true,
      illnessType: "HEMATOLOGICAL_DISORDERS_HEMOPHILIA_THALASSEMIA",
      medicalExpensesIncurred: 50000,
      insuranceOrEmployerReimbursement: 0,
      hasSpecialistPrescription: false,
    });
    expect(res.isEligible).toBe(false);
    expect(res.netSection80ddbDeduction).toBe(0);
  });

  it("should reject claim if disease is non-specified", () => {
    const res = calculateSection80ddbDeduction({
      patientAge: 35,
      isDependentOrSelf: true,
      illnessType: "NON_SPECIFIED_ILLNESS",
      medicalExpensesIncurred: 50000,
      insuranceOrEmployerReimbursement: 0,
      hasSpecialistPrescription: true,
    });
    expect(res.isEligible).toBe(false);
    expect(res.netSection80ddbDeduction).toBe(0);
  });
});
