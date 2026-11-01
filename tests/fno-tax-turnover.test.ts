import { calculateFnoTurnover, TAX_AUDIT_LIMIT_DIGITAL } from "../lib/fnoTaxTurnover";

describe("F&O Turnover & Section 44AB Tax Audit Sentinel", () => {
  it("sums absolute profits and losses plus options premium to compute statutory turnover", () => {
    const report = calculateFnoTurnover({
      trades: [
        { id: "1", instrumentType: "futures", realizedProfitOrLossInr: 50000 },
        { id: "2", instrumentType: "futures", realizedProfitOrLossInr: -80000 }, // absolute 80k
        { id: "3", instrumentType: "options", realizedProfitOrLossInr: 30000, sellPremiumReceivedInr: 45000 },
      ],
      cashTransactionsPercentage: 0,
    });

    // Turnover = |50k| + |-80k| + |30k| + 45k = 2,05,000
    expect(report.totalAbsolutePnlInr).toBe(160000);
    expect(report.totalOptionsPremiumInr).toBe(45000);
    expect(report.totalStatutoryTurnoverInr).toBe(205000);
    expect(report.netRealizedTradingIncomeInr).toBe(0); // 50k - 80k + 30k = 0
    expect(report.taxAuditThresholdInr).toBe(TAX_AUDIT_LIMIT_DIGITAL);
    expect(report.isSection44AbTaxAuditMandatory).toBe(false);
    expect(report.lossCarryForwardPeriodYears).toBe(8);
  });

  it("flags tax audit mandatory when turnover exceeds ₹10 Crores", () => {
    const report = calculateFnoTurnover({
      trades: [
        { id: "1", instrumentType: "options", realizedProfitOrLossInr: 50000000, sellPremiumReceivedInr: 60000000 },
      ],
      cashTransactionsPercentage: 2,
    });

    expect(report.totalStatutoryTurnoverInr).toBe(110000000); // 11 Crores
    expect(report.isSection44AbTaxAuditMandatory).toBe(true);
    expect(report.complianceVerdict).toContain("Tax audit under Section 44AB by a CA is mandatory");
  });
});

