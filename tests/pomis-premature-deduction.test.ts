import { evaluatePomisPrematureEncashment } from "../lib/pomisPrematureDeduction";

describe("POMIS Premature Encashment Deduction Penalty (Feature 212)", () => {
  it("should block withdrawal if held for less than 1 year (12 months)", () => {
    const res = evaluatePomisPrematureEncashment({
      depositAmount: 900000,
      monthsCompleted: 8,
    });
    expect(res.isPrematureAllowed).toBe(false);
    expect(res.mandatoryLockinPeriodMonths).toBe(12);
    expect(res.statusBadge).toBe("BLOCKED_1_YEAR_LOCK");
    expect(res.principalDeductionAmount).toBe(0);
  });

  it("should deduct 2% penalty if closed between 1 year and 3 years (e.g. 24 months)", () => {
    const res = evaluatePomisPrematureEncashment({
      depositAmount: 500000,
      monthsCompleted: 24,
    });
    expect(res.isPrematureAllowed).toBe(true);
    expect(res.statusBadge).toBe("PENALTY_2_PCT");
    expect(res.penaltyDeductionPercent).toBe(2);
    expect(res.principalDeductionAmount).toBe(10000); // 2% of 500,000
    expect(res.netPayoutToDepositor).toBe(490000);
  });

  it("should deduct 1% penalty if closed between 3 years and 5 years (e.g. 48 months)", () => {
    const res = evaluatePomisPrematureEncashment({
      depositAmount: 900000,
      monthsCompleted: 48,
    });
    expect(res.isPrematureAllowed).toBe(true);
    expect(res.statusBadge).toBe("PENALTY_1_PCT");
    expect(res.penaltyDeductionPercent).toBe(1);
    expect(res.principalDeductionAmount).toBe(9000); // 1% of 900,000
    expect(res.netPayoutToDepositor).toBe(891000);
  });

  it("should refund full principal with 0% penalty upon 60 months full maturity", () => {
    const res = evaluatePomisPrematureEncashment({
      depositAmount: 900000,
      monthsCompleted: 60,
    });
    expect(res.isPrematureAllowed).toBe(true);
    expect(res.statusBadge).toBe("MATURED_FULL_PRINCIPAL");
    expect(res.penaltyDeductionPercent).toBe(0);
    expect(res.principalDeductionAmount).toBe(0);
    expect(res.netPayoutToDepositor).toBe(900000);
  });
});

