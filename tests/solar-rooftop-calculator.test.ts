import { calculateSolarRooftopRoi, PM_SURYA_GHAR_MAX_SUBSIDY } from "../lib/solarRooftopCalculator";

describe("Feature 68: Solar Rooftop (PM Surya Ghar) ROI & Subsidy Matrix", () => {
  it("calculates 3 kW system with ₹78,000 subsidy on ₹3,500/mo electricity bill", () => {
    const report = calculateSolarRooftopRoi({
      monthlyElectricityBillInr: 3500,
    });

    expect(report.recommendedCapacityKw).toBe(3);
    expect(report.grossSystemCostInr).toBe(165000); // 3 * 55k
    expect(report.pmSuryaGharSubsidyInr).toBe(PM_SURYA_GHAR_MAX_SUBSIDY); // ₹78,000
    expect(report.netInvestmentAfterSubsidyInr).toBe(87000); // 165k - 78k
    expect(report.paybackPeriodYears).toBeLessThan(3.0); // ~2.4 years payback!
    expect(report.twentyFiveYearNetSavingsInr).toBeGreaterThan(750000);
    expect(report.roiPercentage).toBeGreaterThan(900);
    expect(report.annualCo2OffsetTonnes).toBeGreaterThan(3.0);
  });

  it("calculates 1 kW system with ₹30,000 subsidy on ₹1,000 bill", () => {
    const report = calculateSolarRooftopRoi({
      monthlyElectricityBillInr: 1000,
    });

    expect(report.recommendedCapacityKw).toBe(1);
    expect(report.pmSuryaGharSubsidyInr).toBe(30000);
    expect(report.netInvestmentAfterSubsidyInr).toBe(25000);
    expect(report.paybackPeriodYears).toBeLessThan(3.0);
  });
});
