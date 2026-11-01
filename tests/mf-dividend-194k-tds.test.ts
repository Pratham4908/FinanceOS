import { calculateMfDividend194kTds, SEC_194K_THRESHOLD_INR } from '../lib/mfDividend194kTds';

describe('Mutual Fund Section 194K Dividend TDS Engine', () => {
  it('deducts 10% TDS on IDCW dividends exceeding ₹5,000 and calculates SWP tax savings', () => {
    const report = calculateMfDividend194kTds({
      annualMfDividendReceivedInr: 60000,
      hasPanFurnished: true,
      investorTaxSlabPct: 30,
    });

    expect(report.isTdsDeductible).toBe(true);
    expect(report.statutoryTdsRatePct).toBe(10.0);
    expect(report.tdsWithheldByAmcInr).toBe(6000); // 10% of 60k
    expect(report.netDividendPayoutReceivedInr).toBe(54000);
    expect(report.totalIncomeTaxDueAtSlabInr).toBe(Math.round(60000 * 0.30 * 1.04));
    expect(report.taxSavedBySwitchingToSwpInr).toBeGreaterThan(15000);
  });

  it('exempts dividends up to ₹5,000 from TDS', () => {
    const report = calculateMfDividend194kTds({
      annualMfDividendReceivedInr: 4500,
      hasPanFurnished: true,
    });

    expect(report.isTdsDeductible).toBe(false);
    expect(report.tdsWithheldByAmcInr).toBe(0);
  });
});
