import { compareSsyVsMutualFund } from "../lib/ssyVsMutualFund";

describe("Feature 80: Sukanya Samriddhi (SSY) vs Equity Mutual Fund Multiplier", () => {
  it("compares 15 years of ₹1.5 Lakh annual deposits maturing in 21 years", () => {
    const report = compareSsyVsMutualFund({
      annualInvestmentInr: 150000,
      investmentYears: 15,
      maturityYears: 21,
    });

    expect(report.totalInvestedInr).toBe(2250000); // 1.5L * 15
    // SSY matures to ~₹70-75 Lakhs:
    expect(report.ssyCorpusInr).toBeGreaterThan(6500000);
    // Equity MF (post 12.5% LTCG) matures to >₹1.4 Crores:
    expect(report.equityMfCorpusInr).toBeGreaterThan(11500000);
    expect(report.equityOutperformanceMultiplier).toBeGreaterThan(1.6);
    expect(report.hybrid7030CorpusInr).toBeGreaterThan(report.ssyCorpusInr);
  });
});
