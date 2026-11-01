import { calculateDividendTax, SECTION_194_TDS_THRESHOLD } from "../lib/dividendTaxTracker";

describe("Dividend Distribution Tax & Section 194/194K TDS Tracker", () => {
  it("deducts 10% TDS only on payouts exceeding ₹5,000 threshold", () => {
    const report = calculateDividendTax({
      dividends: [
        { companyOrFundName: "TCS", grossDividendInr: 12000 }, // > 5k, TDS = 1,200
        { companyOrFundName: "Infosys", grossDividendInr: 4500 }, // <= 5k, TDS = 0
        { companyOrFundName: "ITC", grossDividendInr: 8000 }, // > 5k, TDS = 800
      ],
      investorTaxSlabRatePct: 30,
    });

    expect(report.totalGrossDividendsInr).toBe(24500);
    expect(report.totalTdsDeductedInr).toBe(2000); // 1200 + 800
    expect(report.companiesWithTdsDeductions).toEqual(["TCS", "ITC"]);
    expect(report.totalIncomeTaxLiabilityInr).toBe(Math.round(24500 * 0.312)); // ₹7,644
    expect(report.balanceTaxPayableInr).toBe(report.totalIncomeTaxLiabilityInr - 2000);
  });

  it("handles zero dividends cleanly", () => {
    const report = calculateDividendTax({ dividends: [] });
    expect(report.totalGrossDividendsInr).toBe(0);
    expect(report.totalTdsDeductedInr).toBe(0);
  });
});

