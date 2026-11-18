import {
  calculateMsscExitStatus,
  MSSC_MAX_DEPOSIT,
} from "../lib/msscPartialWithdrawalRules";

describe("Feature 350: Mahila Samman Savings Certificate (MSSC) Premature Partial Withdrawal & Emergency Closure Sentinel", () => {
  it("rejects 40% partial withdrawal before 12 months", () => {
    const res = calculateMsscExitStatus({
      initialPrincipalDeposit: 200000,
      actionType: "PARTIAL_WITHDRAWAL_40_PERCENT",
      monthsElapsedSinceOpening: 8,
    });

    expect(res.isPermitted).toBe(false);
    expect(res.maximumPermissibleWithdrawal).toBe(0);
  });

  it("approves 40% partial withdrawal after 12 months", () => {
    const res = calculateMsscExitStatus({
      initialPrincipalDeposit: 200000,
      actionType: "PARTIAL_WITHDRAWAL_40_PERCENT",
      monthsElapsedSinceOpening: 14,
    });

    expect(res.isPermitted).toBe(true);
    expect(res.maximumPermissibleWithdrawal).toBeGreaterThan(80000); // 40% of accrued corpus
    expect(res.actionSummary).toContain("40% PARTIAL WITHDRAWAL APPROVED");
  });

  it("prohibits voluntary closure prior to 6 months", () => {
    const res = calculateMsscExitStatus({
      initialPrincipalDeposit: 200000,
      actionType: "PREMATURE_ACCOUNT_CLOSURE",
      monthsElapsedSinceOpening: 4,
      closureReason: "VOLUNTARY_PREMATURE_EXIT",
    });

    expect(res.isPermitted).toBe(false);
  });

  it("applies 2% interest penalty (5.5% rate) for voluntary closure between 6-24 months", () => {
    const res = calculateMsscExitStatus({
      initialPrincipalDeposit: 200000,
      actionType: "PREMATURE_ACCOUNT_CLOSURE",
      monthsElapsedSinceOpening: 9,
      closureReason: "VOLUNTARY_PREMATURE_EXIT",
    });

    expect(res.isPermitted).toBe(true);
    expect(res.is2PercentPenalDeductionApplied).toBe(true);
    expect(res.applicableCompoundingRatePercent).toBe(5.5);
  });

  it("waives penalty and grants full 7.5% rate on demise or medical emergency", () => {
    const res = calculateMsscExitStatus({
      initialPrincipalDeposit: 200000,
      actionType: "PREMATURE_ACCOUNT_CLOSURE",
      monthsElapsedSinceOpening: 3,
      closureReason: "LIFE_THREATENING_MEDICAL_EMERGENCY",
    });

    expect(res.isPermitted).toBe(true);
    expect(res.is2PercentPenalDeductionApplied).toBe(false);
    expect(res.applicableCompoundingRatePercent).toBe(7.5);
  });
});
