import { analyzeNoCostEmi } from "../lib/noCostEmiAnalyzer";

describe("Feature 72: Credit Card No Cost EMI Opportunity Cost Analyzer", () => {
  it("proves No-Cost EMI is more expensive than full upfront payment when instant discount exists", () => {
    const report = analyzeNoCostEmi({
      itemOriginalPriceInr: 80000,
      tenureMonths: 6,
      bankInterestRatePct: 15.0,
      bankProcessingFeeInr: 199,
      foregoneUpfrontInstantDiscountInr: 3000, // ₹3k card discount on full payment
    });

    expect(report.itemPriceInr).toBe(80000);
    expect(report.tenureMonths).toBe(6);
    expect(report.nominalMonthlyEmiInr).toBe(13333);
    expect(report.hiddenBankGstOnInterestInr).toBeGreaterThan(500); // 18% GST on interest
    expect(report.bankProcessingFeeWithGstInr).toBe(235); // 199 * 1.18
    expect(report.foregoneUpfrontDiscountInr).toBe(3000);
    expect(report.totalHiddenOverheadInr).toBeGreaterThan(3700);

    // Recommendation should strongly favor upfront payment:
    expect(report.netFinancialVerdict.recommendation).toBe("Pay Upfront in Full");
    expect(report.netFinancialVerdict.explanation).toContain("No-Cost EMI");
  });

  it("evaluates zero-discount scenario where liquid arbitrage fund interest may compensate", () => {
    const report = analyzeNoCostEmi({
      itemOriginalPriceInr: 50000,
      tenureMonths: 12,
      bankInterestRatePct: 14.0,
      bankProcessingFeeInr: 99,
      foregoneUpfrontInstantDiscountInr: 0,
    });

    expect(report.opportunityGainIfInvestingCapitalInr).toBeGreaterThan(1500);
  });
});

