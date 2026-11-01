import {
  calculateSgbPortfolio,
  SAMPLE_SGB_TRANCHES,
} from "../lib/sgbTracker";

describe("Feature 46: Sovereign Gold Bond (SGB) Tranche Tracker & YTM Calculator", () => {
  it("calculates total gold weight, invested cost, and guaranteed annual coupon interest", () => {
    const report = calculateSgbPortfolio(SAMPLE_SGB_TRANCHES, 7850);

    // 15g + 10g = 25 grams
    expect(report.totalGrams).toBe(25);
    // Spot value: 25g * ₹7,850 = ₹1,96,250
    expect(report.spotValue).toBe(196250);
    // Annual guaranteed coupon @ 2.5% on issue price
    expect(report.annualInterestEarned).toBeGreaterThan(3000);
    // Market discount vs spot should be positive (buying below physical spot)
    expect(report.secondaryDiscountPct).toBeGreaterThan(0);
    expect(report.totalTaxFreeGainAtMaturity).toBeGreaterThan(0);
  });

  it("handles empty tranche portfolio gracefully", () => {
    const emptyReport = calculateSgbPortfolio([], 7850);
    expect(emptyReport.totalGrams).toBe(0);
    expect(emptyReport.spotValue).toBe(0);
    expect(emptyReport.annualInterestEarned).toBe(0);
    expect(emptyReport.secondaryDiscountPct).toBe(0);
  });
});

