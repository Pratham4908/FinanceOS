import { calculateLtcCashVoucherExemption, LTC_DEEMED_FARE_AIR_INR } from '../lib/ltcCashVoucherScheme';

describe('calculateLtcCashVoucherExemption (Feature 130)', () => {
  it('awards full exemption of ₹1,44,000 when 4 family members spend 3x (₹4,32,000) on 12%+ GST items digitally', () => {
    const report = calculateLtcCashVoucherExemption({
      numberOfFamilyMembers: 4,
      travelClassEntitlement: 'ECONOMY_AIR',
      actualGstSpendingInr: 432000,
      isDigitalPaymentMode: true,
      hasValidGstInvoice: true,
      taxSlabRatePct: 30,
    });

    expect(report.deemedFarePerPersonInr).toBe(LTC_DEEMED_FARE_AIR_INR);
    expect(report.totalDeemedFareInr).toBe(144000);
    expect(report.mandatorySpendingThresholdInr).toBe(432000);
    expect(report.exemptionClaimableInr).toBe(144000);
    expect(report.isFullyExempt).toBe(true);
    expect(report.taxSavedInr).toBe(Math.round(144000 * 0.312));
    expect(report.complianceValidation.threeXRatioSatisfied).toBe(true);
  });

  it('rejects claim if payment was done in cash', () => {
    const report = calculateLtcCashVoucherExemption({
      numberOfFamilyMembers: 2,
      actualGstSpendingInr: 300000,
      isDigitalPaymentMode: false,
      hasValidGstInvoice: true,
    });

    expect(report.exemptionClaimableInr).toBe(0);
    expect(report.isFullyExempt).toBe(false);
    expect(report.complianceValidation.digitalPaymentValid).toBe(false);
  });
});

