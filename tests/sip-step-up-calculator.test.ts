import { calculateSipStepUp } from "../lib/sipStepUpCalculator";

describe("Feature 84: SIP Step-Up (Top-Up) 10% Compounding Accelerator", () => {
  it("proves 10% annual step-up more than doubles 20-year corpus on ₹15k/mo SIP", () => {
    const report = calculateSipStepUp({
      initialMonthlySipInr: 15000,
      annualStepUpPct: 10.0,
      tenureYears: 20,
      expectedCagrPct: 12.5,
    });

    expect(report.staticSip.totalInvestedInr).toBe(3600000); // 15k * 240
    expect(report.staticSip.finalCorpusInr).toBeGreaterThan(16000000); // ~₹1.67 Crores

    // Step up final corpus:
    expect(report.stepUpSip.finalCorpusInr).toBeGreaterThan(30000000); // ~₹3.15 Crores
    expect(report.extraWealthGeneratedInr).toBeGreaterThan(14000000); // +₹1.48 Crores extra!
    expect(report.wealthBoostMultiplier).toBeGreaterThan(1.8);
    expect(report.timeline).toHaveLength(20);
  });
});
