import { monitorGstThreshold } from "../lib/gstThresholdMonitor";

describe("Feature 83: GST Registration Turnover Threshold & Dual-Limit Monitor", () => {
  it("alerts freelancer approaching ₹20 Lakh threshold at ₹17 Lakhs turnover", () => {
    const report = monitorGstThreshold({
      currentFinancialYearTurnoverInr: 1700000,
      businessType: "services_freelancing",
    });

    expect(report.statutoryThresholdLimitInr).toBe(2000000);
    expect(report.thresholdConsumedPercentage).toBe(85.0);
    expect(report.remainingTurnoverBeforeMandatoryGstInr).toBe(300000);
    expect(report.isRegistrationMandatory).toBe(false);
    expect(report.isApproachingThresholdAlert).toBe(true);
    expect(report.recommendedAction).toContain("Threshold Alert");
  });

  it("triggers mandatory registration warning when crossing threshold", () => {
    const report = monitorGstThreshold({
      currentFinancialYearTurnoverInr: 2200000,
      businessType: "services_freelancing",
    });

    expect(report.isRegistrationMandatory).toBe(true);
    expect(report.remainingTurnoverBeforeMandatoryGstInr).toBe(0);
    expect(report.recommendedAction).toContain("MANDATORY REGISTRATION");
  });
});

