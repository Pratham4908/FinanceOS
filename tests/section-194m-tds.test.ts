import { calculateSection194mTds, SEC_194M_THRESHOLD_INR } from '../lib/section194mTds';

describe('Section 194M High-Value Payment TDS Engine', () => {
  it('triggers 2% TDS on contract payment exceeding ₹50 Lakhs without requiring TAN', () => {
    const report = calculateSection194mTds({
      annualAggregatePaymentInr: 6000000,
      paymentCategory: 'CONTRACT_WORK',
      hasPayeePanFurnished: true,
    });

    expect(report.isTdsMandatory).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(2.0);
    expect(report.totalTdsDeductibleInr).toBe(120000); // 2% of 60L
    expect(report.netPayableToPayeeInr).toBe(5880000);
    expect(report.isTanRequired).toBe(false);
    expect(report.challanFormRequired).toContain('Form 26QD');
  });

  it('exempts aggregate payments up to ₹50 Lakhs', () => {
    const report = calculateSection194mTds({
      annualAggregatePaymentInr: 4500000,
      paymentCategory: 'PROFESSIONAL_FEES',
    });

    expect(report.isTdsMandatory).toBe(false);
    expect(report.totalTdsDeductibleInr).toBe(0);
    expect(report.netPayableToPayeeInr).toBe(4500000);
  });
});
