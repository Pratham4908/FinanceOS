import { calculateSection194jTds, SECTION_194J_THRESHOLD_INR } from '../lib/section194jTds';

describe('calculateSection194jTds (Feature 146)', () => {
  it('deducts 2% TDS for Technical Services (FTS) exceeding ₹30,000 threshold', () => {
    const report = calculateSection194jTds({
      invoiceAmountInr: 60000,
      serviceCategory: 'TECHNICAL_SERVICES_FTS',
      hasPanFurnished: true,
      cumulativeFyInvoicesInr: 0,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(2.0);
    expect(report.tdsDeductibleInr).toBe(1200); // 2% of 60,000
    expect(report.netPayoutToPayeeInr).toBe(58800);
    expect(report.statutoryNotes).toContain('Concessional 2% TDS rate');
  });

  it('deducts 10% TDS for Professional Services (Legal/Medical/CA/Consulting)', () => {
    const report = calculateSection194jTds({
      invoiceAmountInr: 50000,
      serviceCategory: 'PROFESSIONAL_SERVICES',
      hasPanFurnished: true,
      cumulativeFyInvoicesInr: 0,
    });

    expect(report.statutoryTdsRatePct).toBe(10.0);
    expect(report.tdsDeductibleInr).toBe(5000);
    expect(report.netPayoutToPayeeInr).toBe(45000);
  });

  it('applies 10% TDS to Director Remuneration regardless of amount (no threshold)', () => {
    const report = calculateSection194jTds({
      invoiceAmountInr: 15000, // < 30k
      serviceCategory: 'DIRECTOR_REMUNERATION',
      hasPanFurnished: true,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(10.0);
    expect(report.tdsDeductibleInr).toBe(1500);
  });
});
