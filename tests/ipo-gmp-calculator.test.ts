import { calculateIpoListingGains } from "../lib/ipoGmpCalculator";

describe("Feature 76: IPO Grey Market Premium (GMP) & Listing Gains Calculator", () => {
  it("calculates strong listing gain on ₹500 IPO with ₹220 GMP", () => {
    const report = calculateIpoListingGains({
      companyName: "TechCorp India",
      issuePriceInr: 500,
      lotSize: 30,
      greyMarketPremiumGmpInr: 220,
      retailSubscriptionTimes: 20,
    });

    expect(report.companyName).toBe("TechCorp India");
    expect(report.lotInvestmentInr).toBe(15000); // 500 * 30
    expect(report.expectedListingPriceInr).toBe(720); // 500 + 220
    expect(report.expectedListingGainPct).toBe(44.0); // 220 / 500 = 44%
    expect(report.expectedProfitPerLotInr).toBe(6600); // 220 * 30
    expect(report.allotmentProbabilityPct).toBe(5.0); // 1 / 20 = 5%
    expect(report.verdict).toBe("Strong Multibagger Listing");
  });

  it("handles negative GMP discount warning", () => {
    const report = calculateIpoListingGains({
      companyName: "RiskyDebt Ltd",
      issuePriceInr: 100,
      lotSize: 100,
      greyMarketPremiumGmpInr: -12,
    });

    expect(report.expectedListingGainPct).toBe(-12.0);
    expect(report.expectedListingPriceInr).toBe(88);
    expect(report.verdict).toBe("Discount / Risk Warning");
  });
});

