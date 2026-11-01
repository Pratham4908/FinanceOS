import { calculateScss, MAX_SCSS_DEPOSIT } from "../lib/scssCalculator";

describe("Feature 60: Senior Citizen Savings Scheme (SCSS) Quarterly Dividend Matrix", () => {
  it("calculates maximum ₹30 Lakh SCSS deposit at 8.2% sovereign rate", () => {
    const report = calculateScss({
      depositAmount: 3000000,
    });

    expect(report.depositAmount).toBe(3000000);
    expect(report.annualInterestRatePct).toBe(8.2);
    // 30,00,000 * 8.2% = ₹2,46,000/yr => ₹61,500/quarter
    expect(report.annualPayoutInr).toBe(246000);
    expect(report.quarterlyPayoutInr).toBe(61500);
    expect(report.monthlyEquivalentCashFlowInr).toBe(20500);
    expect(report.fiveYearTotalInterestPayoutInr).toBe(1230000);
    expect(report.maturityTotalInr).toBe(4230000);

    // Section 80C & 80TTB
    expect(report.section80cTaxDeduction).toBe(150000);
    expect(report.section80ttbInterestExemption).toBe(50000);
    expect(report.taxableInterestAnnualInr).toBe(196000);
    expect(report.tdsApplicable).toBe(true);
    expect(report.quarterlyPayoutCalendar).toHaveLength(4);
  });

  it("clamps deposit between ₹1,000 and ₹30 Lakh statutory cap", () => {
    const reportOver = calculateScss({ depositAmount: 5000000 });
    expect(reportOver.depositAmount).toBe(MAX_SCSS_DEPOSIT);

    const reportUnder = calculateScss({ depositAmount: 500 });
    expect(reportUnder.depositAmount).toBe(1000);
  });
});

