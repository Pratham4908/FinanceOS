import { calculateSection194nCashWithdrawalTds } from '../lib/section194nCashWithdrawalTds';

describe('Feature 241: Section 194N Cash Withdrawal TDS Sentinel', () => {
  it('should apply 2% TDS on cash withdrawals exceeding ₹1 Crore for regular ITR filers', () => {
    const res = calculateSection194nCashWithdrawalTds({
      hasFiledItrInAnyOfPrecedingThreeAys: true,
      aggregatePriorCashWithdrawalsInFy: 9000000,
      currentCashWithdrawalAmount: 3000000, // Total 1.2 Crore
      isExemptEntity: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.filerCategory).toBe('REGULAR_ITR_FILER');
    expect(res.statutoryThreshold).toBe(10000000);
    expect(res.taxableCashPortionAt2Pct).toBe(2000000); // 1.2Cr - 1Cr = 20L
    expect(res.totalTdsAmountWithheld).toBe(40000); // 2% of 20L
    expect(res.netCashHandedOverToCustomer).toBe(3000000 - 40000);
  });

  it('should apply dual-tier 2% and 5% penal TDS for non-filers', () => {
    const res = calculateSection194nCashWithdrawalTds({
      hasFiledItrInAnyOfPrecedingThreeAys: false,
      aggregatePriorCashWithdrawalsInFy: 1500000,
      currentCashWithdrawalAmount: 11000000, // Total 1.25 Crore
      isExemptEntity: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.filerCategory).toBe('NON_FILER_PENAL_TIER');
    expect(res.statutoryThreshold).toBe(2000000);
    expect(res.taxableCashPortionAt2Pct).toBe(8000000); // Tier 20L to 1Cr = 80L
    expect(res.tdsDeductedAt2Pct).toBe(160000); // 2% of 80L
    expect(res.taxableCashPortionAt5Pct).toBe(2500000); // Tier > 1Cr = 25L
    expect(res.tdsDeductedAt5Pct).toBe(125000); // 5% of 25L
    expect(res.totalTdsAmountWithheld).toBe(285000);
  });

  it('should exempt entities like banks and post offices', () => {
    const res = calculateSection194nCashWithdrawalTds({
      hasFiledItrInAnyOfPrecedingThreeAys: false,
      aggregatePriorCashWithdrawalsInFy: 50000000,
      currentCashWithdrawalAmount: 20000000,
      isExemptEntity: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.totalTdsAmountWithheld).toBe(0);
  });
});

