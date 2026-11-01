import { calculateBuyVsRentCompass } from "../lib/buyVsRentCompass";

describe("Buy vs Rent 20-Year Financial Feasibility Compass", () => {
  it("shows significant wealth creation from renting and compounding difference in equity", () => {
    const report = calculateBuyVsRentCompass({
      propertyPriceInr: 8000000, // 80 Lakhs
      downPaymentPct: 20,
      homeLoanInterestRatePct: 8.5,
      homeLoanTenureYears: 20,
      monthlyRentInr: 22000,
      equityInvestmentReturnPct: 12.0,
      propertyPriceAppreciationPct: 5.0,
    });

    expect(report.downPaymentInr).toBe(1600000);
    expect(report.monthlyHomeLoanEmiInr).toBeGreaterThan(54000);
    expect(report.monthlyOutflowDifferenceInr).toBeGreaterThan(30000);
    expect(report.finalRenterInvestmentPortfolioInr).toBeGreaterThan(report.finalPropertyValueAt20YrsInr);
    expect(report.winner).toBe("Renting & Investing the Difference");
  });

  it("handles high rent and high appreciation scenarios", () => {
    const report = calculateBuyVsRentCompass({
      propertyPriceInr: 5000000,
      monthlyRentInr: 35000, // High rental yield
      propertyPriceAppreciationPct: 9.0, // High appreciation
      equityInvestmentReturnPct: 9.0,
    });

    expect(report.finalPropertyValueAt20YrsInr).toBeGreaterThan(25000000);
  });
});

