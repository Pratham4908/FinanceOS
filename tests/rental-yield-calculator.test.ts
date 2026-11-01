import { calculateRentalYield } from "../lib/rentalYieldCalculator";

describe("Feature 66: Real Estate Rental Yield & Capital Appreciation Calculator", () => {
  it("calculates residential rental yield on ₹80 Lakh property with ₹25k/mo rent", () => {
    const report = calculateRentalYield({
      propertyPurchasePriceInr: 8000000,
      monthlyRentInr: 25000,
      propertyType: "residential",
      expectedVacancyWeeksPerYear: 2,
    });

    expect(report.totalAcquisitionCostInr).toBe(8480000); // 80L + 6% stamp duty
    expect(report.grossAnnualRentInr).toBe(300000); // 25k * 12
    expect(report.grossRentalYieldPct).toBeGreaterThan(3.0);
    expect(report.netRentalYieldPct).toBeGreaterThan(2.5);

    // Section 24(a) 30% deduction:
    expect(report.taxSection24aStandardDeductionInr).toBeGreaterThan(80000);
    expect(report.taxableRentalIncomeInr).toBeLessThan(report.grossAnnualRentInr);

    // 10-year wealth creation:
    expect(report.tenYearProjectedCapitalAppreciationInr).toBeGreaterThan(4500000);
    expect(report.tenYearTotalWealthCreatedInr).toBeGreaterThan(7000000);
  });

  it("identifies high-yield commercial property earning 7% net yield", () => {
    const report = calculateRentalYield({
      propertyPurchasePriceInr: 10000000,
      registrationAndStampDutyInr: 600000,
      monthlyRentInr: 75000,
      propertyType: "commercial",
      annualPropertyTaxInr: 15000,
      monthlyMaintenanceSocietyDuesInr: 2000,
      expectedVacancyWeeksPerYear: 0,
    });

    expect(report.grossRentalYieldPct).toBeGreaterThan(8.0);
    expect(report.netRentalYieldPct).toBeGreaterThan(7.5);
    expect(report.yieldVerdict).toContain("Commercial Grade Yield");
  });
});

