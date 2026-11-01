import { calculateMsscInvestment } from "../lib/msscSavingsScheme";

describe("Mahila Samman Savings Certificate (MSSC) Rules (Feature 198)", () => {
  it("should reject investment if applicant is not a female/girl child", () => {
    const res = calculateMsscInvestment({
      isFemaleOrGirlChild: false,
      depositAmount: 150000,
      monthsCompleted: 0,
    });
    expect(res.isEligible).toBe(false);
    expect(res.acceptedDepositAmount).toBe(0);
    expect(res.excessDepositRejected).toBe(150000);
  });

  it("should enforce ₹2,00,000 maximum deposit cap and refund excess", () => {
    const res = calculateMsscInvestment({
      isFemaleOrGirlChild: true,
      depositAmount: 250000, // 50k excess
      monthsCompleted: 24,
    });
    expect(res.isEligible).toBe(true);
    expect(res.acceptedDepositAmount).toBe(200000);
    expect(res.excessDepositRejected).toBe(50000);
    // At 7.5% quarterly compounding for 2 years (8 quarters), 2L becomes ~232,044
    expect(res.maturityMaturityGrossValue).toBe(232044);
    expect(res.tdsWithheldAtSource).toBe(0);
  });

  it("should disallow partial withdrawal before 1 complete year (12 months)", () => {
    const res = calculateMsscInvestment({
      isFemaleOrGirlChild: true,
      depositAmount: 200000,
      monthsCompleted: 10,
      requestedPartialWithdrawalAmount: 50000,
    });
    expect(res.isPartialWithdrawalAllowed).toBe(false);
    expect(res.maxPermissibleWithdrawal).toBe(0);
    expect(res.actualPartialWithdrawalDisbursed).toBe(0);
  });

  it("should permit up to 40% partial withdrawal after 1 year", () => {
    const res = calculateMsscInvestment({
      isFemaleOrGirlChild: true,
      depositAmount: 200000,
      monthsCompleted: 14,
      requestedPartialWithdrawalAmount: 60000,
    });
    expect(res.isPartialWithdrawalAllowed).toBe(true);
    expect(res.maxPermissibleWithdrawal).toBe(80000); // 40% of 200,000
    expect(res.actualPartialWithdrawalDisbursed).toBe(60000);
  });
});
