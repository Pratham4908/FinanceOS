import { evaluateSsyHigherEducationWithdrawal } from "../lib/ssyHigherEducationWithdrawal";

describe("SSY Higher Education 50% Partial Withdrawal (Feature 208)", () => {
  it("should reject withdrawal if girl is under 18 and has not passed 10th standard", () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlAgeAtApplication: 15,
      hasPassed10thStandard: false,
      precedingFinancialYearClosingBalance: 1000000,
      requestedWithdrawalAmount: 300000,
      hasConfirmedAdmissionOrFeeSlip: true,
      chosenPayoutMode: "LUMP_SUM_SINGLE",
    });
    expect(res.isWithdrawalPermitted).toBe(false);
    expect(res.ageOrGradeCriteriaSatisfied).toBe(false);
    expect(res.approvedWithdrawalAmount).toBe(0);
  });

  it("should reject withdrawal if admission offer / fee slip is missing", () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlAgeAtApplication: 18,
      hasPassed10thStandard: true,
      precedingFinancialYearClosingBalance: 1200000,
      requestedWithdrawalAmount: 400000,
      hasConfirmedAdmissionOrFeeSlip: false,
      chosenPayoutMode: "LUMP_SUM_SINGLE",
    });
    expect(res.isWithdrawalPermitted).toBe(false);
    expect(res.eligibilityNotes).toContain("admission offer or official fee slip");
  });

  it("should allow up to 50% withdrawal for girl aged 18+ with admission slip", () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlAgeAtApplication: 18,
      hasPassed10thStandard: true,
      precedingFinancialYearClosingBalance: 2000000,
      requestedWithdrawalAmount: 800000,
      hasConfirmedAdmissionOrFeeSlip: true,
      chosenPayoutMode: "LUMP_SUM_SINGLE",
    });
    expect(res.isWithdrawalPermitted).toBe(true);
    expect(res.maxPermissibleWithdrawal).toBe(1000000); // 50% of 20L
    expect(res.approvedWithdrawalAmount).toBe(800000);
    expect(res.remainingAccountBalance).toBe(1200000);
    expect(res.taxExemptionStatus).toBe("EXEMPT_SECTION_10_11A");
  });

  it("should support 5-year equal installment payout schedule", () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlAgeAtApplication: 16, // Passed 10th standard
      hasPassed10thStandard: true,
      precedingFinancialYearClosingBalance: 1500000,
      requestedWithdrawalAmount: 750000, // exact 50% cap
      hasConfirmedAdmissionOrFeeSlip: true,
      chosenPayoutMode: "ANNUAL_INSTALLMENTS_5_YEARS",
    });
    expect(res.isWithdrawalPermitted).toBe(true);
    expect(res.approvedWithdrawalAmount).toBe(750000);
    expect(res.annualInstallmentAmount).toBe(150000); // 750,000 / 5
  });
});

