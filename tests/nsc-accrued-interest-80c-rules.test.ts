import {
  generateNscAccrualSchedule,
  NSC_CURRENT_ANNUAL_RATE,
  NSC_TENURE_YEARS,
} from "../lib/nscAccruedInterest80cRules";

describe("Feature 298: National Savings Certificate (NSC) Accrued Interest Deemed Reinvestment", () => {
  it("should calculate exact compounding schedule and qualify Years 1-4 for Section 80C deemed reinvestment", () => {
    const res = generateNscAccrualSchedule(100000); // ₹1 Lakh

    expect(res.principalDeposit).toBe(100000);
    expect(res.schedule.length).toBe(5);

    // Year 1: 1,00,000 * 7.7% = 7,700
    expect(res.schedule[0].interestAccruedDuringYear).toBe(7700);
    expect(res.schedule[0].isEligibleForSection80CReinvestment).toBe(true);
    expect(res.schedule[0].eligible80cAmount).toBe(7700);

    // Year 2: (1,00,000 + 7,700) * 7.7% = 1,07,700 * 0.077 = 8,293
    expect(res.schedule[1].interestAccruedDuringYear).toBe(8293);
    expect(res.schedule[1].isEligibleForSection80CReinvestment).toBe(true);

    // Year 5 (Maturity): Not eligible for 80C reinvestment
    expect(res.schedule[4].isEligibleForSection80CReinvestment).toBe(false);
    expect(res.schedule[4].eligible80cAmount).toBe(0);
    expect(res.taxableMaturityYear5Interest).toBe(res.schedule[4].interestAccruedDuringYear);

    // Total payout should be ~1.449 Lakhs
    expect(res.totalMaturityPayout).toBeGreaterThan(144000);
    expect(res.totalInterestEarned).toBe(res.totalMaturityPayout - 100000);
  });
});

