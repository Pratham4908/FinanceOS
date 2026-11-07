import { calculateScssSection194aTds } from '../lib/scssSection194aTdsFloor';

describe('Feature 248: SCSS ₹50k TDS Floor Sentinel (Section 194A)', () => {
  it('should withhold 10% TDS when senior citizen interest exceeds ₹50,000 without Form 15H', () => {
    const res = calculateScssSection194aTds({
      seniorCitizenAgeYears: 65,
      annualScssDepositAmount: 1500000, // 15L * 8.2% = 1,23,000 > 50,000
      hasSubmittedForm15h: false,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryTdsExemptionThreshold).toBe(50000);
    expect(res.tdsRatePercent).toBe(10.0);
    expect(res.totalAnnualInterestEarned).toBe(123000);
    expect(res.totalTdsDeductibleAmount).toBe(12300); // 10% of 1,23,000
    expect(res.netAnnualInterestPayoutReceived).toBe(123000 - 12300);
  });

  it('should enforce zero TDS when senior citizen submits valid Form 15H', () => {
    const res = calculateScssSection194aTds({
      seniorCitizenAgeYears: 70,
      annualScssDepositAmount: 3000000, // Max 30L deposit
      hasSubmittedForm15h: true,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isForm15hEffective).toBe(true);
    expect(res.totalTdsDeductibleAmount).toBe(0);
    expect(res.netAnnualInterestPayoutReceived).toBe(res.totalAnnualInterestEarned);
  });
});

