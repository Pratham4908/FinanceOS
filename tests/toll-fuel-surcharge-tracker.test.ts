import { calculateFuelAndTollWaivers } from "../lib/tollFuelSurchargeTracker";

describe("FASTag Toll & Fuel Surcharge Waiver Tracker", () => {
  it("calculates 1% surcharge waiver and 18% GST savings on eligible fuel spend", () => {
    const report = calculateFuelAndTollWaivers({
      monthlyFuelSpendInr: 10000,
      monthlyFastagTollInr: 2500,
      averageTxAmountInr: 2500,
      monthlyFuelWaiverCapInr: 400,
    });

    expect(report.monthlyFuelSurchargeSavedInr).toBe(100); // 1% of 10k
    expect(report.monthlyGstSavedOnSurchargeInr).toBe(18); // 18% of 100
    expect(report.annualFuelSurchargeWaiverTotalInr).toBe(118 * 12); // ₹1,416 saved/yr!
    expect(report.isTxWithinWaiverRange).toBe(true);
    expect(report.tollOptimizingAdvice).toContain("NHAI Monthly Local Pass");
  });

  it("disallows waiver if average transaction is below ₹400", () => {
    const report = calculateFuelAndTollWaivers({
      monthlyFuelSpendInr: 1000,
      monthlyFastagTollInr: 500,
      averageTxAmountInr: 250, // Below 400 min spend
    });

    expect(report.isTxWithinWaiverRange).toBe(false);
    expect(report.monthlyFuelSurchargeSavedInr).toBe(0);
  });
});

