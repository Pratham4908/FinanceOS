import { calculateSection194iaPropertyTds, SEC_194IA_THRESHOLD_INR } from '../lib/section194iaPropertyTds';

describe('Section 194-IA Property Purchase TDS Engine', () => {
  it('enforces 1% TDS on HIGHER Stamp Duty Value when SDV exceeds consideration', () => {
    const report = calculateSection194iaPropertyTds({
      actualSaleConsiderationInr: 8500000, // ₹85 Lakhs
      stampDutyValueInr: 9200000, // ₹92 Lakhs (SDV higher)
      hasSellerPanFurnished: true,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.benchmarkBaseValueInr).toBe(9200000);
    expect(report.statutoryTdsRatePct).toBe(1.0);
    expect(report.tdsDeductibleByBuyerInr).toBe(92000); // 1% of 92 Lakhs
    expect(report.netRemittancePayableToSellerInr).toBe(8500000 - 92000);
    expect(report.isTanRequired).toBe(false);
    expect(report.complianceChallanForm).toContain('Form 26QB');
  });

  it('exempts property below ₹50 Lakhs threshold', () => {
    const report = calculateSection194iaPropertyTds({
      actualSaleConsiderationInr: 4500000,
      stampDutyValueInr: 4800000,
    });

    expect(report.isTdsApplicable).toBe(false);
    expect(report.tdsDeductibleByBuyerInr).toBe(0);
  });

  it('exempts agricultural land from TDS', () => {
    const report = calculateSection194iaPropertyTds({
      actualSaleConsiderationInr: 10000000,
      stampDutyValueInr: 10000000,
      isAgriculturalLand: true,
    });

    expect(report.isTdsApplicable).toBe(false);
  });
});
