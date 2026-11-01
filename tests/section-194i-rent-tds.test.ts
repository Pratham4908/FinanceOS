import { calculateSection194iRentTds } from '../lib/section194iRentTds';

describe('Section 194-IB and Section 194-I Rent TDS Engine', () => {
  it('applies 2% TDS under Section 194-IB for individual paying > ₹50,000 monthly rent', () => {
    const report = calculateSection194iRentTds({
      monthlyRentInr: 65000,
      tenantType: 'INDIVIDUAL_SALARIED_NON_AUDIT',
      hasLandlordPanFurnished: true,
    });

    expect(report.isTdsMandatory).toBe(true);
    expect(report.statutorySection).toBe('SECTION_194_IB');
    expect(report.statutoryTdsRatePct).toBe(2.0);
    expect(report.monthlyTdsDeductibleInr).toBe(1300);
    expect(report.isTanRequired).toBe(false);
    expect(report.complianceChallanForm).toContain('Form 26QC');
  });

  it('exempts individual rent below ₹50,000/month', () => {
    const report = calculateSection194iRentTds({
      monthlyRentInr: 45000,
      tenantType: 'INDIVIDUAL_SALARIED_NON_AUDIT',
    });

    expect(report.isTdsMandatory).toBe(false);
    expect(report.monthlyTdsDeductibleInr).toBe(0);
  });

  it('applies 10% TDS and requires TAN for business audit entity rent under Section 194-I', () => {
    const report = calculateSection194iRentTds({
      monthlyRentInr: 30000, // Annual = 3,60,000 > 2,40,000
      tenantType: 'BUSINESS_TAX_AUDIT_ENTITY',
      propertyType: 'RESIDENTIAL_LAND_BUILDING',
      hasLandlordPanFurnished: true,
    });

    expect(report.isTdsMandatory).toBe(true);
    expect(report.statutorySection).toBe('SECTION_194_I');
    expect(report.statutoryTdsRatePct).toBe(10.0);
    expect(report.monthlyTdsDeductibleInr).toBe(3000);
    expect(report.isTanRequired).toBe(true);
    expect(report.complianceChallanForm).toContain('Form 26Q');
  });
});
