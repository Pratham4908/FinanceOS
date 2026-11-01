import { calculateSection194oEcomTds } from '../lib/section194oEcomTds';

describe('Section 194-O E-Commerce Operator TDS Engine', () => {
  it('exempts individual seller with sales up to ₹5,00,000', () => {
    const report = calculateSection194oEcomTds({
      annualGrossSalesInr: 420000,
      sellerEntityType: 'INDIVIDUAL_OR_HUF',
      hasSellerPanFurnished: true,
    });

    expect(report.isExemptUnder5LakhThreshold).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(0);
    expect(report.totalTdsDeductedByPlatformInr).toBe(0);
    expect(report.netSellerPayoutInr).toBe(420000);
  });

  it('applies revised 0.1% TDS on individual sales exceeding ₹5,00,000', () => {
    const report = calculateSection194oEcomTds({
      annualGrossSalesInr: 1500000,
      sellerEntityType: 'INDIVIDUAL_OR_HUF',
      hasSellerPanFurnished: true,
    });

    expect(report.isExemptUnder5LakhThreshold).toBe(false);
    expect(report.statutoryTdsRatePct).toBe(0.1);
    expect(report.totalTdsDeductedByPlatformInr).toBe(1500); // 0.1% of 15L
    expect(report.netSellerPayoutInr).toBe(1498500);
  });

  it('applies 0.1% TDS on company seller without any threshold exemption', () => {
    const report = calculateSection194oEcomTds({
      annualGrossSalesInr: 300000,
      sellerEntityType: 'COMPANY_OR_PARTNERSHIP_FIRM',
      hasSellerPanFurnished: true,
    });

    expect(report.isExemptUnder5LakhThreshold).toBe(false);
    expect(report.statutoryTdsRatePct).toBe(0.1);
    expect(report.totalTdsDeductedByPlatformInr).toBe(300);
  });
});
