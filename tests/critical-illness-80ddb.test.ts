import { calculateSection80ddb } from "../lib/criticalIllness80ddb";

describe("Section 80DDB Critical Illness Medical Deduction Shield", () => {
  it("allows up to ₹1,00,000 deduction for senior citizens net of insurance reimbursement", () => {
    const report = calculateSection80ddb({
      patientAge: 68,
      actualMedicalExpenditureInr: 150000,
      insuranceReimbursementReceivedInr: 40000, // net outflow = 110,000
      taxSlabRatePct: 30,
    });

    expect(report.isSeniorCitizen).toBe(true);
    expect(report.statutoryMaxCapInr).toBe(100000);
    expect(report.netEligibleDeductionInr).toBe(100000); // capped at 1L
    expect(report.taxSavedInr).toBe(31200); // 1L * 31.2%
  });

  it("limits deduction to ₹40,000 for non-seniors", () => {
    const report = calculateSection80ddb({
      patientAge: 42,
      actualMedicalExpenditureInr: 90000,
    });

    expect(report.isSeniorCitizen).toBe(false);
    expect(report.statutoryMaxCapInr).toBe(40000);
    expect(report.netEligibleDeductionInr).toBe(40000);
  });
});

