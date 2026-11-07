import { evaluateScssDefenceRetireeRules } from "../lib/scssDefenceRetireeRules";

describe("SCSS Defence Retiree Special Age 50 Relaxation (Feature 216)", () => {
  it("should permit Defence retiree aged 52 to open SCSS within 1 month of retirement", () => {
    const res = evaluateScssDefenceRetireeRules({
      retireeAgeYears: 52,
      isDefenceServicesPersonnel: true,
      monthsSinceReceiptOfRetirementBenefits: 0.8,
      depositAmount: 3000000,
      monthsCompletedSinceAccountOpening: 6,
    });
    expect(res.isEligibleForDefenceRelaxation).toBe(true);
    expect(res.acceptedDepositAmount).toBe(3000000);
    // 30L @ 8.2% quarterly = 61,500
    expect(res.quarterlyInterestEstimate).toBe(61500);
  });

  it("should reject if Defence retiree is under 50 years old", () => {
    const res = evaluateScssDefenceRetireeRules({
      retireeAgeYears: 48,
      isDefenceServicesPersonnel: true,
      monthsSinceReceiptOfRetirementBenefits: 0.5,
      depositAmount: 2000000,
      monthsCompletedSinceAccountOpening: 0,
    });
    expect(res.isEligibleForDefenceRelaxation).toBe(false);
    expect(res.ageRequirementSatisfied).toBe(false);
  });

  it("should reject if investment is attempted beyond 1 month of receiving retirement benefits", () => {
    const res = evaluateScssDefenceRetireeRules({
      retireeAgeYears: 54,
      isDefenceServicesPersonnel: true,
      monthsSinceReceiptOfRetirementBenefits: 2.5, // > 1 month
      depositAmount: 2500000,
      monthsCompletedSinceAccountOpening: 0,
    });
    expect(res.isEligibleForDefenceRelaxation).toBe(false);
    expect(res.timeLimitSatisfied).toBe(false);
    expect(res.regulatoryNotice).toContain("within 1 month");
  });

  it("should reject non-defence individual attempting to use age 50 relaxation", () => {
    const res = evaluateScssDefenceRetireeRules({
      retireeAgeYears: 53,
      isDefenceServicesPersonnel: false,
      monthsSinceReceiptOfRetirementBenefits: 0.5,
      depositAmount: 1000000,
      monthsCompletedSinceAccountOpening: 0,
    });
    expect(res.isEligibleForDefenceRelaxation).toBe(false);
  });
});

