import { calculateSection194nCashTds } from '../lib/section194nCashWithdrawalRules';

describe('Feature 323: Section 194N Cash Withdrawal TDS Sentinel', () => {
  it('deducts 2% TDS on regular filer cash withdrawals exceeding ₹1 Crore with PAN', () => {
    const res = calculateSection194nCashTds({
      payeeCategory: 'INDIVIDUAL_OR_BUSINESS',
      isRegularItrFiler: true,
      currentWithdrawalAmount: 2000000,
      priorWithdrawalsInFy: 10000000, // Exactly ₹1 Crore previously
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsDeductedOnCurrentTx).toBe(40000); // 2% on ₹20 Lakhs
    expect(res.totalTdsDeductedInFy).toBe(40000);
    expect(res.thresholdApplicable).toBe(10000000);
  });

  it('exempts regular filer withdrawals below ₹1 Crore', () => {
    const res = calculateSection194nCashTds({
      payeeCategory: 'INDIVIDUAL_OR_BUSINESS',
      isRegularItrFiler: true,
      currentWithdrawalAmount: 2500000,
      priorWithdrawalsInFy: 5000000, // Total 75 Lakhs
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductedOnCurrentTx).toBe(0);
  });

  it('penalizes non-filer with 2% TDS between ₹20 Lakhs and ₹1 Crore', () => {
    const res = calculateSection194nCashTds({
      payeeCategory: 'INDIVIDUAL_OR_BUSINESS',
      isRegularItrFiler: false,
      currentWithdrawalAmount: 1000000, // ₹10 Lakhs
      priorWithdrawalsInFy: 2000000, // ₹20 Lakhs prior
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsDeductedOnCurrentTx).toBe(20000); // 2% on ₹10 Lakhs
    expect(res.thresholdApplicable).toBe(2000000);
  });

  it('escalates non-filer TDS to 5% on amounts exceeding ₹1 Crore', () => {
    // Total 1.2 Crore for non-filer: 2% on 80L (1.6L) + 5% on 20L (1L) = 2.6L total
    const res = calculateSection194nCashTds({
      payeeCategory: 'INDIVIDUAL_OR_BUSINESS',
      isRegularItrFiler: false,
      currentWithdrawalAmount: 2000000, // ₹20 Lakhs
      priorWithdrawalsInFy: 10000000, // ₹1 Crore prior
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsDeductedOnCurrentTx).toBe(100000); // 5% on ₹20 Lakhs above ₹1 Cr
    expect(res.totalTdsDeductedInFy).toBe(260000); // 1.6L + 1L
  });

  it('applies enhanced ₹3 Crore threshold to co-operative societies under Finance Act 2023', () => {
    const res = calculateSection194nCashTds({
      payeeCategory: 'COOPERATIVE_SOCIETY',
      isRegularItrFiler: true,
      currentWithdrawalAmount: 5000000,
      priorWithdrawalsInFy: 20000000, // Total 2.5 Crores
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.thresholdApplicable).toBe(30000000);
    expect(res.tdsDeductedOnCurrentTx).toBe(0);
  });

  it('exempts APMC commission agents completely', () => {
    const res = calculateSection194nCashTds({
      payeeCategory: 'APMC_COMMISSION_AGENT',
      isRegularItrFiler: true,
      currentWithdrawalAmount: 20000000,
      priorWithdrawalsInFy: 50000000,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductedOnCurrentTx).toBe(0);
    expect(res.exemptionGround).toContain('APMC commission agents');
  });
});
