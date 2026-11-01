import { evaluatePpfGuardianCombinedLimit } from "../lib/ppfMinorGuardianCeiling";

describe("PPF Minor Account Clubbing & Guardian ₹1.5L Ceiling (Feature 202)", () => {
  it("should approve combined deposit within ₹1,50,000 without penalty", () => {
    const res = evaluatePpfGuardianCombinedLimit({
      guardianSelfDepositAmount: 100000,
      minorAccountDepositAmount: 50000,
    });
    expect(res.combinedTotalDeposit).toBe(150000);
    expect(res.isCeilingBreached).toBe(false);
    expect(res.excessDepositTreatedAsIrregular).toBe(0);
    expect(res.eligibleDeductionSection80C).toBe(150000);
    expect(res.interestEarnedOnExcessPortion).toBe(0);
  });

  it("should detect breach when guardian + minor exceed ₹1.5L and assign 0% interest on excess", () => {
    const res = evaluatePpfGuardianCombinedLimit({
      guardianSelfDepositAmount: 150000,
      minorAccountDepositAmount: 100000,
    });
    expect(res.combinedTotalDeposit).toBe(250000);
    expect(res.isCeilingBreached).toBe(true);
    expect(res.excessDepositTreatedAsIrregular).toBe(100000);
    expect(res.eligibleDeductionSection80C).toBe(150000);
    expect(res.interestEarnedOnExcessPortion).toBe(0); // 0% on excess
    expect(res.irregularityResolutionAction).toContain("earns 0% interest and will be refunded");
  });

  it("should club multiple minor accounts under the single guardian ceiling", () => {
    const res = evaluatePpfGuardianCombinedLimit({
      guardianSelfDepositAmount: 50000,
      minorAccountDepositAmount: 70000,
      secondMinorDepositAmount: 60000,
    });
    expect(res.combinedTotalDeposit).toBe(180000);
    expect(res.isCeilingBreached).toBe(true);
    expect(res.excessDepositTreatedAsIrregular).toBe(30000);
  });
});
