import { evaluateCreditScoreHealth } from "../lib/creditScoreHealth";

describe("Credit Score Health & CUR Sentinel", () => {
  it("rates profile with 15% utilization and perfect payments as Elite", () => {
    const report = evaluateCreditScoreHealth({
      totalCreditLimitInr: 500000,
      totalCurrentOutstandingInr: 75000, // 15%
      onTimePaymentPercentage: 100,
      creditAgeYears: 6,
      numberOfHardInquiriesPast12Months: 1,
      hasMixedCredit: true,
    });

    expect(report.creditUtilizationRatioPct).toBe(15);
    expect(report.utilizationRating).toBe("Excellent (<30%)");
    expect(report.scoreHealthStatus).toBe("Elite");
    expect(report.maxRecommendedCardSpendInr).toBe(150000);
  });

  it("flags danger when utilization exceeds 50%", () => {
    const report = evaluateCreditScoreHealth({
      totalCreditLimitInr: 200000,
      totalCurrentOutstandingInr: 130000, // 65%
      onTimePaymentPercentage: 96,
      creditAgeYears: 2,
      numberOfHardInquiriesPast12Months: 4,
      hasMixedCredit: false,
    });

    expect(report.creditUtilizationRatioPct).toBe(65);
    expect(report.utilizationRating).toBe("Critical Danger (>50%)");
    expect(report.scoreHealthStatus).not.toBe("Elite");
  });
});

