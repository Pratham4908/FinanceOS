import { calculateSection194cTds, SECTION_194C_SINGLE_THRESHOLD_INR } from '../lib/section194cWithholding';

describe('calculateSection194cTds (Feature 137)', () => {
  it('deducts 1% TDS for individual contractor when invoice exceeds ₹30,000', () => {
    const report = calculateSection194cTds({
      invoiceAmountInr: 45000,
      contractorType: 'INDIVIDUAL_OR_HUF',
      hasPanFurnished: true,
      cumulativeFyInvoicesInr: 0,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(1.0);
    expect(report.tdsDeductibleInr).toBe(450);
    expect(report.netPayoutToContractorInr).toBe(44550);
    expect(report.thresholdApplied).toBe('SINGLE_INVOICE_EXCEEDS_30K');
  });

  it('deducts 2% TDS for company or LLP contractor when cumulative FY exceeds ₹1,00,000', () => {
    const report = calculateSection194cTds({
      invoiceAmountInr: 25000, // single invoice < 30k
      cumulativeFyInvoicesInr: 90000, // total becomes 115k > 100k
      contractorType: 'COMPANY_OR_FIRM_OR_LLP',
      hasPanFurnished: true,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(2.0);
    expect(report.tdsDeductibleInr).toBe(500); // 2% of 25,000
    expect(report.thresholdApplied).toBe('CUMULATIVE_FY_EXCEEDS_100K');
  });

  it('penalizes with 20% TDS under Section 206AA if PAN is missing', () => {
    const report = calculateSection194cTds({
      invoiceAmountInr: 50000,
      contractorType: 'INDIVIDUAL_OR_HUF',
      hasPanFurnished: false,
    });

    expect(report.statutoryTdsRatePct).toBe(20.0);
    expect(report.tdsDeductibleInr).toBe(10000); // 20% of 50,000
    expect(report.guidance).toContain('Section 206AA mandates punitive 20% TDS');
  });
});

