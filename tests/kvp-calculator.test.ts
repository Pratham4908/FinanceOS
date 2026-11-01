import { calculateKvp, KVP_DOUBLING_MONTHS } from "../lib/kvpCalculator";

describe("Feature 63: Kisan Vikas Patra (KVP) Doubling Timeline Engine", () => {
  it("calculates exact 2x doubling of ₹5,00,000 in 115 months", () => {
    const report = calculateKvp({
      depositAmount: 500000,
    });

    expect(report.depositAmount).toBe(500000);
    expect(report.maturityAmountInr).toBe(1000000);
    expect(report.totalInterestEarnedInr).toBe(500000);
    expect(report.doublingMonths).toBe(KVP_DOUBLING_MONTHS);
    expect(report.doublingYearsAndMonths).toContain("9 Years");
    expect(report.lockInMonths).toBe(30);
    expect(report.canBePledgedForBankLoans).toBe(true);
    expect(report.prematureWithdrawalSchedule).toHaveLength(5);
  });

  it("clamps minimum deposit to ₹1,000", () => {
    const report = calculateKvp({ depositAmount: 100 });
    expect(report.depositAmount).toBe(1000);
    expect(report.maturityAmountInr).toBe(2000);
  });
});

