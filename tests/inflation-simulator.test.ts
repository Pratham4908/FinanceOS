import { calculateInflationTimeline } from "../lib/inflationSimulator";

describe("Feature 43: Real-Time Inflation Purchasing Power Erosion Simulator", () => {
  it("calculates accurate purchasing power degradation over 10 years at 6% inflation", () => {
    const report = calculateInflationTimeline(100000, 6.0);

    // ₹100,000 / (1.06^10 = 1.7908) ~ ₹55,839
    expect(report.principalAmount).toBe(100000);
    expect(report.tenYearLossPct).toBeGreaterThanOrEqual(40);
    expect(report.tenYearLossPct).toBeLessThanOrEqual(50);
    expect(report.tenYearPurchasingPower).toBeLessThan(60000);
    expect(report.tenYearPurchasingPower).toBeGreaterThan(50000);

    // Verify timeline length
    expect(report.timeline.length).toBe(6);

    // Verify commodity affordability drops over time
    const year1 = report.timeline[0];
    const year10 = report.timeline[3];
    expect(year10.chaiCupsPurchasable).toBeLessThan(year1.chaiCupsPurchasable);
    expect(year10.petrolLitersPurchasable).toBeLessThan(year1.petrolLitersPurchasable);

    // Equity growth should substantially outpace inflation
    expect(year10.investedEquityValue).toBeGreaterThan(300000);
  });

  it("handles high inflation scenarios and updates advice", () => {
    const hyperReport = calculateInflationTimeline(50000, 9.0);
    expect(hyperReport.tenYearLossPct).toBeGreaterThan(55);
    expect(hyperReport.advice).toContain("erase ~");
  });
});

