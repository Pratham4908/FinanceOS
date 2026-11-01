import { calculatePpfProjection, MAX_PPF_ANNUAL_DEPOSIT } from "../lib/ppfCalculator";

describe("Feature 54: Public Provident Fund (PPF) 15-Year EEE Compounding Matrix", () => {
  it("calculates 15-year PPF maturity at 7.1% for ₹1.5 Lakh annual deposit", () => {
    const report = calculatePpfProjection({
      annualDeposit: 150000,
      tenureYears: 15,
      depositFrequency: "annual_lump_sum_april",
    });

    expect(report.totalPrincipalInvested).toBe(2250000);
    // At 7.1%, 15 annual deposits of 1.5L should mature to ~₹40.6 Lakhs
    expect(report.maturityCorpus).toBeGreaterThan(3900000);
    expect(report.maturityCorpus).toBeLessThan(4400000);
    expect(report.totalTaxFreeInterest).toBeGreaterThan(1600000);
    expect(report.wealthMultiplierRatio).toBeGreaterThan(1.7);
    expect(report.schedule).toHaveLength(15);

    // Verify loan eligibility activates at year 3
    expect(report.schedule[0].loanAvailable).toBe(0);
    expect(report.schedule[2].loanAvailable).toBeGreaterThan(0);

    // Verify partial withdrawal activates at year 7
    expect(report.schedule[5].partialWithdrawalEligible).toBe(0);
    expect(report.schedule[6].partialWithdrawalEligible).toBeGreaterThan(0);
  });

  it("calculates 20-year extension with higher compounding corpus", () => {
    const report15 = calculatePpfProjection({ annualDeposit: 150000, tenureYears: 15 });
    const report20 = calculatePpfProjection({ annualDeposit: 150000, tenureYears: 20 });

    expect(report20.maturityCorpus).toBeGreaterThan(report15.maturityCorpus * 1.5);
    expect(report20.schedule).toHaveLength(20);
  });

  it("clamps deposits to statutory range (₹500 to ₹1,50,000)", () => {
    const reportUnder = calculatePpfProjection({ annualDeposit: 100 });
    expect(reportUnder.annualDeposit).toBe(500);

    const reportOver = calculatePpfProjection({ annualDeposit: 500000 });
    expect(reportOver.annualDeposit).toBe(MAX_PPF_ANNUAL_DEPOSIT);
  });
});

