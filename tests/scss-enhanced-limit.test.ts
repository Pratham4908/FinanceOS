import { calculateScssEnhanced, SCSS_MAX_DEPOSIT_LIMIT_INR } from '../lib/scssEnhancedLimit';

describe('SCSS Enhanced ₹30 Lakh Limit & Quarterly Yield Engine', () => {
  it('calculates quarterly payouts for enhanced ₹30 Lakhs maximum deposit at 8.2%', () => {
    const report = calculateScssEnhanced({
      depositAmountInr: 3000000,
      depositorAgeYears: 65,
      isForm15hSubmitted: true,
      interestRatePct: 8.2,
    });

    expect(report.depositAmountInr).toBe(SCSS_MAX_DEPOSIT_LIMIT_INR);
    expect(report.annualInterestPayoutInr).toBe(246000); // 30L * 8.2%
    expect(report.quarterlyInterestPayoutInr).toBe(61500); // 246000 / 4
    expect(report.total5YearInterestInr).toBe(1230000); // 246000 * 5
    expect(report.section80cDeductionYear1Inr).toBe(150000);
    expect(report.section80TtbExemptionInr).toBe(50000);
    expect(report.annualTdsWithheldInr).toBe(0); // Form 15H submitted
  });

  it('deducts 10% Section 194A TDS when Form 15H is not submitted and interest exceeds ₹50k', () => {
    const report = calculateScssEnhanced({
      depositAmountInr: 1000000,
      depositorAgeYears: 62,
      isForm15hSubmitted: false,
    });

    expect(report.annualInterestPayoutInr).toBe(82000);
    expect(report.annualTdsWithheldInr).toBe(8200); // 10% of 82,000
  });
});
