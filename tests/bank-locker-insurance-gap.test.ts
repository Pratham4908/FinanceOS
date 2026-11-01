import { calculateBankLockerInsuranceGap } from "../lib/bankLockerInsuranceGap";

describe("Bank Locker 100x Liability Cap & Insurance Gap Radar", () => {
  it("exposes massive uninsured shortfall on ₹25L jewelry stored in locker with ₹3,500 rent", () => {
    const report = calculateBankLockerInsuranceGap({
      annualLockerRentInr: 3500,
      estimatedValuablesInsideLockerInr: 2500000,
      hasStandaloneValuableInsurance: false,
    });

    // 100x rent = ₹3,50,000 max RBI compensation
    expect(report.rbiStatutoryBankLiabilityCapInr).toBe(350000);
    // Uncovered gap = 25,00,000 - 3,50,000 = ₹21,50,000
    expect(report.uncoveredRiskGapInr).toBe(2150000);
    expect(report.insuranceShortfallStatus).toBe("Critical Unprotected Gap");
    expect(report.remedyAction).toContain("uninsured exposure of ₹21,50,000");
  });

  it("marks as adequate when private standalone insurance is active", () => {
    const report = calculateBankLockerInsuranceGap({
      annualLockerRentInr: 4000,
      estimatedValuablesInsideLockerInr: 2000000,
      hasStandaloneValuableInsurance: true,
    });

    expect(report.uncoveredRiskGapInr).toBe(0);
    expect(report.insuranceShortfallStatus).toBe("Adequate Standalone Cover");
  });
});

