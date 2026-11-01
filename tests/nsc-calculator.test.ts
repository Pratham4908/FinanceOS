import { calculateNsc } from "../lib/nscCalculator";

describe("Feature 62: National Savings Certificate (NSC VIII Issue) 5-Year Compounding Matrix", () => {
  it("calculates ₹1,00,000 NSC deposit at 7.7% compounding over 5 years", () => {
    const report = calculateNsc({
      depositAmount: 100000,
    });

    expect(report.depositAmount).toBe(100000);
    expect(report.annualRatePct).toBe(7.7);
    // 1,00,000 * (1.077)^5 = ~1,44,903
    expect(report.maturityCorpusInr).toBeGreaterThan(144000);
    expect(report.maturityCorpusInr).toBeLessThan(146000);
    expect(report.wealthMultiplierRatio).toBe(1.45);
    expect(report.yearSchedule).toHaveLength(5);

    // Deemed 80C reinvestment for years 1-4
    expect(report.totalDeemed80cReinvestmentInr).toBeGreaterThan(30000);
    expect(report.year5TaxableInterestInr).toBeGreaterThan(10000);
  });

  it("clamps minimum deposit to ₹1,000", () => {
    const report = calculateNsc({ depositAmount: 200 });
    expect(report.depositAmount).toBe(1000);
  });
});

