import { evaluatePotdPrematureWithdrawal } from "../lib/potdPrematureRules";

describe("POTD Premature Rules & Section 80C Clawback (Feature 186)", () => {
  it("should block withdrawal if requested before 6 months", () => {
    const res = evaluatePotdPrematureWithdrawal({
      depositAmount: 100000,
      tenorYears: 5,
      claimed80C: true,
      monthsCompleted: 4,
      contractRate: 7.5,
    });
    expect(res.isPermitted).toBe(false);
    expect(res.statusBadge).toBe("BLOCKED");
    expect(res.effectiveInterestRate).toBe(0);
    expect(res.interestEarned).toBe(0);
  });

  it("should calculate POSA penalty if withdrawn between 6 and 12 months", () => {
    const res = evaluatePotdPrematureWithdrawal({
      depositAmount: 200000,
      tenorYears: 5,
      claimed80C: true,
      monthsCompleted: 9,
      contractRate: 7.5,
      posaRate: 4.0,
    });
    expect(res.isPermitted).toBe(true);
    expect(res.statusBadge).toBe("POSA_PENALTY");
    expect(res.effectiveInterestRate).toBe(4.0);
    expect(res.penaltyPercentage).toBe(3.5);
    expect(res.is80CReversed).toBe(true);
    expect(res.clawbackTaxableAmount).toBe(200000);
    // 200,000 * 4% * (9/12) = 6000
    expect(res.interestEarned).toBe(6000);
  });

  it("should deduct 2% penalty from applicable completed tenor rate after 1 year", () => {
    const res = evaluatePotdPrematureWithdrawal({
      depositAmount: 100000,
      tenorYears: 5,
      claimed80C: false,
      monthsCompleted: 24, // 2 years
      contractRate: 7.5,
      completedTenorRate: 7.0, // 2-year rate
    });
    expect(res.isPermitted).toBe(true);
    expect(res.statusBadge).toBe("TENOR_PENALTY");
    expect(res.effectiveInterestRate).toBe(5.0); // 7.0 - 2.0
    expect(res.is80CReversed).toBe(false);
    // 100,000 * 5% * 2 years = 10000
    expect(res.interestEarned).toBe(10000);
  });

  it("should award full interest without penalty when completed full maturity", () => {
    const res = evaluatePotdPrematureWithdrawal({
      depositAmount: 100000,
      tenorYears: 5,
      claimed80C: true,
      monthsCompleted: 60,
      contractRate: 7.5,
    });
    expect(res.isPermitted).toBe(true);
    expect(res.statusBadge).toBe("MATURED");
    expect(res.effectiveInterestRate).toBe(7.5);
    expect(res.is80CReversed).toBe(false);
    expect(res.clawbackTaxableAmount).toBe(0);
    expect(res.interestEarned).toBe(37500);
  });
});
