import { calculateBalanceTransfer } from "../lib/homeLoanBalanceTransfer";

describe("Feature 75: Home Loan Balance Transfer & Tenure Reduction Simulator", () => {
  it("calculates balance transfer on ₹50 Lakhs loan reducing rate from 9.25% to 8.40%", () => {
    const report = calculateBalanceTransfer({
      outstandingPrincipalInr: 5000000,
      currentInterestRatePct: 9.25,
      remainingTenureMonths: 240, // 20 years
      newOfferedRatePct: 8.40,
      newBankProcessingFeeInr: 10000,
      modtStampDutyAndLegalFeeInr: 15000,
    });

    expect(report.outstandingPrincipalInr).toBe(5000000);
    expect(report.currentEmiInr).toBe(45793);
    expect(report.newEmiInr).toBe(43075);
    expect(report.monthlyEmiSavingsInr).toBe(2718);
    expect(report.totalSwitchingChargesInr).toBe(25000);

    // Scenario A: Lower EMI saves >₹6 Lakhs interest
    expect(report.scenarioA_LowerEmi.grossInterestSavedInr).toBeGreaterThan(600000);
    expect(report.scenarioA_LowerEmi.netSavingsAfterSwitchingFeesInr).toBeGreaterThan(600000);
    expect(report.scenarioA_LowerEmi.paybackPeriodMonths).toBeLessThan(12); // Under 1 year payback!

    // Scenario B: Same EMI cuts tenure by ~2-3 years:
    expect(report.scenarioB_TenureReductionKeepingEmiSame.tenureShortenedMonths).toBeGreaterThan(24);
    expect(report.scenarioB_TenureReductionKeepingEmiSame.netSavingsAfterSwitchingFeesInr).toBeGreaterThan(700000);
    expect(report.verdict).toContain("HIGHLY RECOMMENDED");
  });
});

