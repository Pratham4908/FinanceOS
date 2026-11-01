import { calculateAdvanceTax } from "../lib/advanceTaxForecaster";

describe("Advance Tax Installment & Section 234B/234C Forecaster", () => {
  it("generates 4 quarterly installments for regular taxpayers with net tax > 10,000", () => {
    const report = calculateAdvanceTax({
      totalEstimatedTaxLiabilityInr: 250000,
      tdsAlreadyDeductedInr: 50000, // net tax = 200,000
      isPresumptiveSection44ADorADA: false,
    });

    expect(report.isAdvanceTaxApplicable).toBe(true);
    expect(report.netAssessedTaxLiabilityInr).toBe(200000);
    expect(report.installments.length).toBe(4);
    expect(report.installments[0].cumulativeTargetAmountInr).toBe(30000); // 15%
    expect(report.installments[1].cumulativeTargetAmountInr).toBe(90000); // 45%
    expect(report.installments[2].cumulativeTargetAmountInr).toBe(150000); // 75%
    expect(report.installments[3].cumulativeTargetAmountInr).toBe(200000); // 100%
  });

  it("handles Section 44ADA single installment by March 15", () => {
    const report = calculateAdvanceTax({
      totalEstimatedTaxLiabilityInr: 150000,
      isPresumptiveSection44ADorADA: true,
    });

    expect(report.installments.length).toBe(1);
    expect(report.installments[0].dueDate).toBe("15th March");
    expect(report.installments[0].cumulativeTargetPct).toBe(100);
  });
});

