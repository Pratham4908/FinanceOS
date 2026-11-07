import { calculateSection194nCashTds } from '../lib/section194nNonFilerCashTdsRules';

describe('Feature 281: Section 194N Non-Filer Cash TDS Rules', () => {
  it('triggers 2% TDS between ₹20L and ₹1Cr, and 5% above ₹1Cr for non-filers', () => {
    // Withdrawal of ₹50L with ₹0 prior -> ₹30L in 2% bracket = ₹60,000 TDS
    const resTier1 = calculateSection194nCashTds({
      currentCashWithdrawalAmount: 5000000,
      aggregateCashWithdrawnInFySoFar: 0,
      hasFiledItrForPreceding3Years: false,
      isExemptEntityGovtOrBank: false,
    });

    expect(resTier1.isTdsApplicable).toBe(true);
    expect(resTier1.punitiveNonFilerStatusApplied).toBe(true);
    expect(resTier1.applicableThreshold).toBe(2000000);
    expect(resTier1.tdsTier2PercentAmount).toBe(60000); // 2% of 30L
    expect(resTier1.totalTdsAmountToDeduct).toBe(60000);

    // Withdrawal of ₹1.2 Cr with ₹0 prior -> ₹80L @ 2% (=1.6L) + ₹20L @ 5% (=1L) = ₹2,60,000 TDS
    const resTier2 = calculateSection194nCashTds({
      currentCashWithdrawalAmount: 12000000,
      aggregateCashWithdrawnInFySoFar: 0,
      hasFiledItrForPreceding3Years: false,
      isExemptEntityGovtOrBank: false,
    });

    expect(resTier2.tdsTier2PercentAmount).toBe(160000);
    expect(resTier2.tdsTier5PercentAmount).toBe(100000);
    expect(resTier2.totalTdsAmountToDeduct).toBe(260000);
  });

  it('applies standard ₹1 Crore threshold for compliant filers', () => {
    const resCompliant = calculateSection194nCashTds({
      currentCashWithdrawalAmount: 8000000, // ₹80 Lakhs (below 1 Cr)
      aggregateCashWithdrawnInFySoFar: 0,
      hasFiledItrForPreceding3Years: true,
      isExemptEntityGovtOrBank: false,
    });

    expect(resCompliant.isTdsApplicable).toBe(false);
    expect(resCompliant.applicableThreshold).toBe(10000000);
    expect(resCompliant.totalTdsAmountToDeduct).toBe(0);
  });
});

