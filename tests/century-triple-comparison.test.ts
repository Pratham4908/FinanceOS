import { compareCenturyTripleWealth } from "../lib/centuryTripleComparison";

describe("Century Sovereign SSY vs PPF vs Equity SIP Matrix", () => {
  it("compares 21-year wealth accumulation accurately across all 3 vehicles", () => {
    const report = compareCenturyTripleWealth({
      annualDepositInr: 150000, // ₹1.5L max 80C
      depositYears: 15,
      totalTenureYears: 21,
    });

    expect(report.totalInvestedInr).toBe(2250000); // 22.5 Lakhs
    expect(report.ssyCorpusInr).toBeGreaterThan(report.ppfCorpusInr); // 8.2% beats 7.1%
    expect(report.ssyVsPpfGainInr).toBeGreaterThan(1000000); // > 10 Lakhs sovereign gain!
    expect(report.equityMfPostTaxCorpusInr).toBeGreaterThan(report.ssyCorpusInr);
    expect(report.equityVsSsyGainInr).toBeGreaterThan(4000000); // Equity outpaces by > 40L
  });
});
