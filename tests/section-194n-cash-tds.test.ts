import { calculateSection194nCashTds } from '../lib/section194nCashTds';

describe('Section 194N Cash Withdrawal TDS Engine', () => {
  it('applies 2% TDS on excess above ₹1 Crore for compliant ITR filer', () => {
    const report = calculateSection194nCashTds({
      annualAggregateCashWithdrawnInr: 15000000, // ₹1.5 Crore
      hasFiledItrPast3Years: true,
    });

    expect(report.isTdsApplicable).toBe(true);
    expect(report.statutoryThresholdInr).toBe(10000000);
    // 2% of 50 Lakhs excess = 1,00,000
    expect(report.totalTdsDeductedInr).toBe(100000);
    expect(report.netCashReceivedInHandInr).toBe(14900000);
  });

  it('triggers 2% and 5% penal rates on non-filer exceeding ₹1 Crore cash withdrawal', () => {
    const report = calculateSection194nCashTds({
      annualAggregateCashWithdrawnInr: 12000000, // ₹1.2 Crore
      hasFiledItrPast3Years: false,
    });

    expect(report.isTdsApplicable).toBe(true);
    // 2% on (1Cr - 20L = 80L) = 1,60,000
    expect(report.tdsAt2PctAmountInr).toBe(160000);
    // 5% on (1.2Cr - 1Cr = 20L) = 1,00,000
    expect(report.tdsAt5PctAmountInr).toBe(100000);
    expect(report.totalTdsDeductedInr).toBe(260000);
  });

  it('exempts cash withdrawals within ₹1 Crore for regular filers', () => {
    const report = calculateSection194nCashTds({
      annualAggregateCashWithdrawnInr: 7500000,
      hasFiledItrPast3Years: true,
    });

    expect(report.isTdsApplicable).toBe(false);
    expect(report.totalTdsDeductedInr).toBe(0);
  });
});
