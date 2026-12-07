import {
  addMonthsToCalendarDate,
  calculateAccruedFdInterest,
  calculateEstimatedFdMaturity,
  validateFixedDepositDraft,
} from "../lib/fixedDeposits";

const validDraft = {
  bankName: "My Bank",
  depositAmount: "100000",
  interestRate: "7.25",
  startDate: "2026-01-31",
  maturityDate: "2027-01-31",
  maturityAmount: "107450",
  payoutOption: "cumulative" as const,
  periodicPayoutAmount: "",
  taxSaver80C: false,
};

describe("fixed deposit input validation", () => {
  it("accepts explicit principal, maturity dates, and maturity amount", () => {
    expect(validateFixedDepositDraft(validDraft)).toEqual({ valid: true, tenureMonths: 12 });
  });

  it.each(["2026-02-30", "not-a-date", "2026-1-01"])("rejects invalid calendar dates: %s", (startDate) => {
    expect(validateFixedDepositDraft({ ...validDraft, startDate })).toMatchObject({ valid: false });
  });

  it("rejects maturity before the start date and an amount below principal", () => {
    expect(validateFixedDepositDraft({ ...validDraft, maturityDate: "2026-01-30" })).toMatchObject({ valid: false });
    expect(validateFixedDepositDraft({ ...validDraft, maturityAmount: "99999" })).toMatchObject({ valid: false });
  });

  it("requires a five-year minimum for the tax-saver option", () => {
    expect(validateFixedDepositDraft({ ...validDraft, taxSaver80C: true })).toMatchObject({ valid: false });
    expect(validateFixedDepositDraft({ ...validDraft, maturityDate: "2031-01-31", taxSaver80C: true })).toMatchObject({ valid: true, tenureMonths: 60 });
  });

  it("requires periodic payout amounts when interest is paid before maturity", () => {
    expect(validateFixedDepositDraft({ ...validDraft, payoutOption: "monthly_payout" })).toMatchObject({ valid: false });
    expect(validateFixedDepositDraft({ ...validDraft, payoutOption: "quarterly_payout", periodicPayoutAmount: "725" })).toMatchObject({ valid: true });
  });

  it("computes maturity dates safely across month-end boundaries", () => {
    expect(addMonthsToCalendarDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToCalendarDate("2026-01-15", 12)).toBe("2027-01-15");
  });

  it("estimates cumulative maturity and monthly payout amounts accurately", () => {
    const cumulative = calculateEstimatedFdMaturity({
      principal: 100000,
      annualRate: 7.25,
      compoundingFrequency: "quarterly",
      payoutOption: "cumulative",
      startDate: "2026-01-01",
      maturityDate: "2027-01-01",
    });
    expect(cumulative).not.toBeNull();
    expect(cumulative?.tenureMonths).toBe(12);
    expect(cumulative?.periodicPayoutAmount).toBe(0);
    expect(cumulative?.maturityAmount).toBeGreaterThan(107400);
    expect(cumulative?.maturityAmount).toBeLessThan(107500);

    const monthly = calculateEstimatedFdMaturity({
      principal: 120000,
      annualRate: 6,
      compoundingFrequency: "quarterly",
      payoutOption: "monthly_payout",
      startDate: "2026-01-01",
      maturityDate: "2027-01-01",
    });
    expect(monthly).toEqual({
      maturityAmount: 120000,
      periodicPayoutAmount: 600,
      tenureMonths: 12,
    });
  });

  it("tracks upcoming, active, and matured FD accrued interest states", () => {
    const sampleFd = {
      depositAmount: 100000,
      maturityAmount: 107450,
      tenureMonths: 12,
      payoutOption: "cumulative" as const,
      periodicPayoutAmount: 0,
      startDate: "2026-01-01",
      maturityDate: "2027-01-01",
    };

    expect(calculateAccruedFdInterest(sampleFd, new Date("2025-12-15T12:00:00Z"))).toMatchObject({
      status: "upcoming",
      accruedInterest: 0,
      progressPercent: 0,
    });

    const mid = calculateAccruedFdInterest(sampleFd, new Date("2026-07-02T12:00:00Z"));
    expect(mid.status).toBe("active");
    expect(mid.accruedInterest).toBeGreaterThan(3000);
    expect(mid.accruedInterest).toBeLessThan(4500);
    expect(mid.progressPercent).toBeGreaterThan(40);
    expect(mid.progressPercent).toBeLessThan(60);

    expect(calculateAccruedFdInterest(sampleFd, new Date("2027-01-01T12:00:00Z"))).toEqual({
      accruedInterest: 7450,
      accruedValue: 107450,
      daysLeft: 0,
      progressPercent: 100,
      status: "matured",
    });
  });
});
