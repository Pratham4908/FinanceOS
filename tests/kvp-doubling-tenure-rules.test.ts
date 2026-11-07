import {
  calculateKvpMaturityAndExit,
  KVP_MATURITY_MONTHS,
  KVP_MIN_LOCKIN_MONTHS,
} from "../lib/kvpDoublingTenureRules";

describe("Feature 291: Kisan Vikas Patra (KVP) Doubling Tenure & Rule 7 Rules", () => {
  it("should exactly double the investment at 115 months", () => {
    const res = calculateKvpMaturityAndExit({
      depositAmount: 100000,
      holdingMonthsElapsed: 115,
    });

    expect(res.maturityAmount).toBe(200000);
    expect(res.isFullyMatured).toBe(true);
    expect(res.currentRedemptionValue).toBe(200000);
    expect(res.accruedInterestSoFar).toBe(100000);
  });

  it("should prohibit exit before 30 months under Rule 7", () => {
    const res = calculateKvpMaturityAndExit({
      depositAmount: 50000,
      holdingMonthsElapsed: 24, // 2 years (< 30 months)
    });

    expect(res.canPrematurelyExit).toBe(false);
    expect(res.prematureExitRule).toContain("strictly prohibited before 30 months");
  });

  it("should allow exit at month 36 with table rate of 1211 per 1000", () => {
    const res = calculateKvpMaturityAndExit({
      depositAmount: 100000,
      holdingMonthsElapsed: 36,
    });

    expect(res.canPrematurelyExit).toBe(true);
    expect(res.currentRedemptionValue).toBe(121100); // 100 * 1211
    expect(res.accruedInterestSoFar).toBe(21100);
  });

  it("should allow exit at month 60 with table rate of 1377 per 1000", () => {
    const res = calculateKvpMaturityAndExit({
      depositAmount: 200000,
      holdingMonthsElapsed: 60,
    });

    expect(res.canPrematurelyExit).toBe(true);
    expect(res.currentRedemptionValue).toBe(275400); // 200 * 1377
    expect(res.accruedInterestSoFar).toBe(75400);
  });
});

