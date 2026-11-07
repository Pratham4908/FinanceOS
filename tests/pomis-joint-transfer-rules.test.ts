import { evaluatePomisAccountConversion } from "../lib/pomisJointTransferRules";

describe("POMIS Single-to-Joint Account Transfer & Payout Rules (Feature 222)", () => {
  it("should expand limit from ₹9L to ₹15L upon conversion to joint account", () => {
    const res = evaluatePomisAccountConversion({
      conversionType: "SINGLE_TO_JOINT",
      existingPrincipalDeposit: 900000,
      newSecondaryDepositAmount: 600000,
      currentNumberOfHolders: 1,
      targetNumberOfHolders: 2,
    });
    expect(res.isConversionPermitted).toBe(true);
    expect(res.statutoryLimitPerAccount).toBe(1500000);
    expect(res.acceptedTotalDeposit).toBe(1500000);
    expect(res.excessDepositBlocked).toBe(0);
    // (15,00,000 * 7.4% / 12) = 9,250 total monthly -> 4,625 each
    expect(res.totalMonthlyPayoutCombined).toBe(9250);
    expect(res.monthlyInterestPerHolder.length).toBe(2);
    expect(res.monthlyInterestPerHolder[0].monthlyPayout).toBe(4625);
  });

  it("should cap deposit at ₹9 Lakhs when converting back to single holder", () => {
    const res = evaluatePomisAccountConversion({
      conversionType: "JOINT_TO_SINGLE",
      existingPrincipalDeposit: 1200000,
      currentNumberOfHolders: 2,
      targetNumberOfHolders: 1,
    });
    expect(res.statutoryLimitPerAccount).toBe(900000);
    expect(res.acceptedTotalDeposit).toBe(900000);
    expect(res.excessDepositBlocked).toBe(300000);
    // (9,00,000 * 7.4% / 12) = 5,550
    expect(res.totalMonthlyPayoutCombined).toBe(5550);
  });
});

