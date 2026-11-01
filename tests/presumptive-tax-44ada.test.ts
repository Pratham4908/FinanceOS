import { calculatePresumptiveTax, MAX_44ADA_LIMIT } from "../lib/presumptiveTax44ada";

describe("Feature 57: Section 44ADA Freelance / Professional Presumptive Taxation", () => {
  it("calculates 50% presumptive profit on ₹30 Lakhs professional income", () => {
    const report = calculatePresumptiveTax({
      grossProfessionalReceipts: 3000000,
      otherIncome: 0,
    });

    expect(report.grossReceipts).toBe(3000000);
    expect(report.presumptiveTaxableIncome).toBe(1500000); // 50% of 30L
    expect(report.allowableBusinessExpensesDeemed).toBe(1500000);
    expect(report.totalTaxableIncome).toBe(1500000);

    // On 15L taxable income under New Regime:
    // 0-3L: 0, 3-7L: 20k, 7-10L: 30k, 10-12L: 30k, 12-15L: 60k => 1,40,000 + 4% cess = ₹1,45,600
    expect(report.totalTaxPayable).toBe(145600);
    expect(report.effectiveTaxRatePct).toBeLessThan(5); // ~4.9% of gross 30L!
    expect(report.advanceTaxDeadline).toBe("15th March");
  });

  it("yields ₹0 tax if gross receipts are ₹14 Lakhs (taxable income ₹7 Lakhs eligible for 87A rebate)", () => {
    const report = calculatePresumptiveTax({
      grossProfessionalReceipts: 1400000,
    });

    expect(report.presumptiveTaxableIncome).toBe(700000);
    expect(report.totalTaxPayable).toBe(0); // 87A rebate
  });

  it("clamps receipts to ₹75 Lakh statutory limit", () => {
    const report = calculatePresumptiveTax({
      grossProfessionalReceipts: 10000000,
    });

    expect(report.grossReceipts).toBe(MAX_44ADA_LIMIT);
  });
});

