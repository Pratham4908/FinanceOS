import { calculateGoldFormatComparison } from "../lib/goldComparisonMatrix";

describe("Feature 74: Physical Gold vs Digital Gold vs Gold ETF vs SGB 4-Way Compass", () => {
  it("compares ₹5 Lakhs gold investment across all 4 formats over 8 years", () => {
    const report = calculateGoldFormatComparison(500000, 8, 9.0);

    expect(report.investmentAmountInr).toBe(500000);
    expect(report.tenureYears).toBe(8);
    expect(report.formats).toHaveLength(4);

    const sgb = report.formats.find((f) => f.format === "sgb");
    const physical = report.formats.find((f) => f.format === "physical_gold");
    const etf = report.formats.find((f) => f.format === "gold_etf");
    const digital = report.formats.find((f) => f.format === "digital_gold");

    expect(sgb?.annualInterestCouponPct).toBe(2.5);
    expect(sgb?.gstRatePct).toBe(0.0);
    expect(physical?.gstRatePct).toBe(3.0);
    expect(digital?.makingChargesOrSpreadPct).toBeGreaterThan(3.0);

    // SGB must produce significantly higher ending wealth than physical gold:
    expect(sgb!.projectedEndingWealthInr).toBeGreaterThan(physical!.projectedEndingWealthInr);
    expect(report.sgbAlphaOverPhysicalInr).toBeGreaterThan(240000);
    expect(report.bestFormatVerdict).toContain("SGB is Undisputed Winner");
  });
});
