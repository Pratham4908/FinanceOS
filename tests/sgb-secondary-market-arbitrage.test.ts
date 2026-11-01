import { calculateSgbSecondaryArbitrage } from "../lib/sgbSecondaryMarketArbitrage";

describe("Feature 77: SGB Secondary Market Discount & YTM Arbitrage Engine", () => {
  it("identifies 6.49% discount on SGBNOV28 trading at ₹7,200 vs ₹7,700 spot", () => {
    const report = calculateSgbSecondaryArbitrage({
      symbol: "SGBNOV28",
      issuePricePerGramInr: 5200,
      currentMarketTradingPriceInr: 7200,
      physicalGoldSpotPricePerGramInr: 7700,
      maturityDate: "2028-11-20",
      remainingYearsToMaturity: 2.0,
    });

    expect(report.symbol).toBe("SGBNOV28");
    expect(report.discountVsSpotInr).toBe(500); // 7700 - 7200
    expect(report.discountVsSpotPct).toBeGreaterThan(6.0); // ~6.49%
    expect(report.annualCouponInr).toBe(130); // 2.5% of 5200
    expect(report.tenGramArbitrageSavingsInr).toBe(5000); // 500 * 10
    expect(report.annualizedYtmPct).toBeGreaterThan(5.0);
    expect(report.isLucrativeArbitrage).toBe(true);
  });
});

