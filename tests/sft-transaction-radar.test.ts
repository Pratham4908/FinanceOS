import { auditSftTransactions } from "../lib/sftTransactionRadar";

describe("High-Value SFT Transaction Radar", () => {
  it("flags cash credit card payment exceeding ₹1 Lakh and high savings deposit", () => {
    const report = auditSftTransactions([
      {
        id: "1",
        category: "credit_card_cash_payment",
        amountInr: 150000, // ₹1.5L cash paid for CC bill
        description: "HDFC Card Bill Cash Payment",
      },
      {
        id: "2",
        category: "savings_bank_cash_deposit",
        amountInr: 1200000, // ₹12L cash deposit
        description: "ICICI Savings Cash Deposit",
      },
      {
        id: "3",
        category: "immovable_property",
        amountInr: 2500000, // ₹25L (< ₹30L threshold)
        description: "Plot token advance",
      },
    ]);

    expect(report.totalTransactionsAudited).toBe(3);
    expect(report.flaggedSftCount).toBe(2);
    expect(report.highestRiskLevel).toBe("High");
    expect(report.alerts[0].rule.regulatoryCode).toBe("SFT-006A");
    expect(report.alerts[1].rule.regulatoryCode).toBe("SFT-004");
  });

  it("marks all clear for regular low value transactions", () => {
    const report = auditSftTransactions([
      {
        id: "1",
        category: "savings_bank_cash_deposit",
        amountInr: 50000,
        description: "ATM Cash Deposit",
      },
    ]);

    expect(report.flaggedSftCount).toBe(0);
    expect(report.highestRiskLevel).toBe("Safe");
  });
});

