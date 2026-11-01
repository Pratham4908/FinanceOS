import { calculateCreditCardCashAdvance } from "../lib/creditCardCashAdvance";

describe("Credit Card Cash Advance / ATM Trap Calculator", () => {
  it("computes minimum fee and zero grace period charges on ₹10,000 withdrawal", () => {
    const report = calculateCreditCardCashAdvance({
      withdrawalAmountInr: 10000,
      daysUntilRepayment: 30,
    });

    // 2.5% of 10k is 250, so minimum fee of ₹500 applies
    expect(report.cashAdvanceFeeInr).toBe(500);
    expect(report.gstOnFeeInr).toBe(90); // 18% of 500
    // Monthly rate 3.75% * 10k = ~₹375 interest
    expect(report.accumulatedDailyInterestInr).toBeGreaterThan(350);
    expect(report.accumulatedDailyInterestInr).toBeLessThan(390);
    expect(report.totalFinanceChargesAndFeesInr).toBeGreaterThan(1000);
    expect(report.effectiveAnnualPercentageRatePct).toBeGreaterThan(100); // Massive APR annualized!
  });

  it("calculates wasted excess cost compared to bank overdraft/personal loan", () => {
    const report = calculateCreditCardCashAdvance({
      withdrawalAmountInr: 50000,
      daysUntilRepayment: 45,
    });

    expect(report.personalLoanAlternativeCostInr).toBeLessThan(800);
    expect(report.wastedExcessCostInr).toBeGreaterThan(2500);
  });
});

