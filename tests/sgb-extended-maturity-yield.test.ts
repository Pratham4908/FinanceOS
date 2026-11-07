import { calculateSgbExtendedMaturityYield } from '../lib/sgbExtendedMaturityYield';

describe('Feature 236: SGB Extended Maturity Yield Precision', () => {
  it('should calculate 100% tax-free 8-year final maturity return with all 16 semi-annual coupons', () => {
    const res = calculateSgbExtendedMaturityYield({
      initialIssuePricePerGram: 2684,
      exitPricePerGram: 6132,
      holdingPeriodYears: 8,
      quantityGrams: 50,
      annualCouponRatePercent: 2.75, // Series 2015-16 had 2.75%
      isIndividualResidentInvestor: true,
    });

    expect(res.isRedemptionTaxFreeSection47viic).toBe(true);
    expect(res.capitalGainsTaxPayable).toBe(0);
    expect(res.semiAnnualCouponsCount).toBe(16);
    expect(res.exitTenureClassification).toBe('FINAL_8_YEAR_MATURITY');
    expect(res.annualizedCagrPercent).toBeGreaterThan(11);
    expect(res.taxShieldSavingsAt12_5Pct).toBe(Math.round((res.grossCapitalGains * 0.125)));
  });

  it('should support 7th year RBI premature exit window with 14 coupon periods', () => {
    const res = calculateSgbExtendedMaturityYield({
      initialIssuePricePerGram: 2901,
      exitPricePerGram: 7200,
      holdingPeriodYears: 7,
      quantityGrams: 20,
      annualCouponRatePercent: 2.5,
      isIndividualResidentInvestor: true,
    });

    expect(res.isRedemptionTaxFreeSection47viic).toBe(true);
    expect(res.semiAnnualCouponsCount).toBe(14);
    expect(res.exitTenureClassification).toBe('EARLY_RBI_EXIT_WINDOW');
    expect(res.capitalGainsTaxPayable).toBe(0);
  });
});

