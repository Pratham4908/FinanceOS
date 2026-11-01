import { evaluateRbiChargebackLiability } from '../lib/creditCardChargeback';

describe('evaluateRbiChargebackLiability (Feature 122)', () => {
  it('awards ZERO liability when fraud reported within 3 days without OTP sharing', () => {
    const report = evaluateRbiChargebackLiability({
      disputedAmountInr: 85000,
      daysPassedSinceFraud: 2,
      creditCardLimitInr: 300000,
      cardHolderSharedOtpOrPin: false,
    });

    expect(report.customerMaxLiabilityInr).toBe(0);
    expect(report.zeroLiabilityStatus).toBe(true);
    expect(report.statutoryCategory).toBe('ZERO_LIABILITY');
    expect(report.bankMandatoryShadowCreditDueDays).toBe(10);
  });

  it('caps liability to ₹10,000 for cards with limit <= 5L when reported between 4 to 7 days', () => {
    const report = evaluateRbiChargebackLiability({
      disputedAmountInr: 75000,
      daysPassedSinceFraud: 5,
      creditCardLimitInr: 300000,
      cardHolderSharedOtpOrPin: false,
    });

    expect(report.customerMaxLiabilityInr).toBe(10000);
    expect(report.statutoryCategory).toBe('LIMITED_LIABILITY');
  });

  it('caps liability to ₹25,000 for premium cards > 5L limit when reported between 4 to 7 days', () => {
    const report = evaluateRbiChargebackLiability({
      disputedAmountInr: 120000,
      daysPassedSinceFraud: 6,
      creditCardLimitInr: 800000,
      cardHolderSharedOtpOrPin: false,
    });

    expect(report.customerMaxLiabilityInr).toBe(25000);
  });

  it('flags customer negligence if OTP was shared', () => {
    const report = evaluateRbiChargebackLiability({
      disputedAmountInr: 40000,
      daysPassedSinceFraud: 1,
      creditCardLimitInr: 200000,
      cardHolderSharedOtpOrPin: true,
    });

    expect(report.statutoryCategory).toBe('CUSTOMER_NEGLIGENCE');
    expect(report.customerMaxLiabilityInr).toBe(40000);
  });
});

