import {
  calculateSsyProjection,
  CURRENT_SSY_RATE_PCT,
  MAX_SSY_ANNUAL_DEPOSIT,
} from "../lib/ssyCalculator";

describe("Feature 53: Sukanya Samriddhi Yojana (SSY) Wealth Vault", () => {
  it("calculates 21-year maturity with 15 years of ₹1.5 Lakh annual deposits at 8.2%", () => {
    const params = {
      girlChildAge: 1,
      annualDeposit: MAX_SSY_ANNUAL_DEPOSIT, // ₹1,50,000/yr
      annualInterestRatePct: CURRENT_SSY_RATE_PCT,
    };

    const report = calculateSsyProjection(params);

    // 15 years * 1.5L = ₹22.5 Lakhs invested
    expect(report.totalPrincipalInvested).toBe(2250000);
    // Over 21 years @ 8.2%, maturity corpus reaches ~₹65 Lakhs - ₹72 Lakhs!
    expect(report.maturityCorpus).toBeGreaterThan(6500000);
    expect(report.totalTaxFreeInterestEarned).toBeGreaterThan(4000000);
    expect(report.interestMultiplierRatio).toBeGreaterThanOrEqual(1.8);
    // At age 18, 50% partial withdrawal should be available
    expect(report.educationWithdrawalAvailableAt18).toBeGreaterThan(2000000);
    expect(report.timeline.length).toBe(21);
  });

  it("clamps annual deposit between ₹250 and ₹1,50,000", () => {
    const reportOver = calculateSsyProjection({ girlChildAge: 3, annualDeposit: 250000 });
    expect(reportOver.totalPrincipalInvested).toBe(150000 * 15);

    const reportUnder = calculateSsyProjection({ girlChildAge: 3, annualDeposit: 100 });
    expect(reportUnder.totalPrincipalInvested).toBe(250 * 15);
  });
});

