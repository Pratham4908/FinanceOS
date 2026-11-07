import { calculateSection194mPersonalPaymentTds } from '../lib/section194mPersonalPaymentTds';

describe('Feature 237: Section 194M 5% TDS on Contractors & Professionals', () => {
  it('should deduct 5% TDS on payments exceeding ₹50 Lakhs for personal/non-audited payer', () => {
    const res = calculateSection194mPersonalPaymentTds({
      isPayerIndividualOrHufNotAudited: true,
      isForPersonalPurposeOrNonAuditedBusiness: true,
      aggregatePaymentsToPayeeInFy: 6500000,
      currentPaymentAmount: 2000000,
      payeeHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.excessAmountSubjectToTds).toBe(1500000); // 65L - 50L threshold = 15L taxable portion
    expect(res.tdsAmountWithheld).toBe(75000); // 5% of 15,00,000
    expect(res.netPayoutToPayee).toBe(2000000 - 75000);
  });

  it('should exempt payments when aggregate FY payments are <= ₹50 Lakhs', () => {
    const res = calculateSection194mPersonalPaymentTds({
      isPayerIndividualOrHufNotAudited: true,
      isForPersonalPurposeOrNonAuditedBusiness: true,
      aggregatePaymentsToPayeeInFy: 4800000,
      currentPaymentAmount: 1000000,
      payeeHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmountWithheld).toBe(0);
  });

  it('should apply 20% penal rate under Section 206AA if payee lacks PAN', () => {
    const res = calculateSection194mPersonalPaymentTds({
      isPayerIndividualOrHufNotAudited: true,
      isForPersonalPurposeOrNonAuditedBusiness: true,
      aggregatePaymentsToPayeeInFy: 6000000,
      currentPaymentAmount: 1000000,
      payeeHasValidPan: false,
    });

    expect(res.tdsRatePercent).toBe(20.0);
    expect(res.tdsAmountWithheld).toBe(200000); // 20% of 10,00,000
  });
});

