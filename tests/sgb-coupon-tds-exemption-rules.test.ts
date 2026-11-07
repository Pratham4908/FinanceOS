import { calculateSgbCouponRules } from '../lib/sgbCouponTdsExemptionRules';

describe('Feature 278: SGB Semi-Annual Coupon & TDS Exemption Rules', () => {
  it('confirms 0% TDS under Section 193 Proviso (iv) and calculates nominal coupon', () => {
    const res = calculateSgbCouponRules({
      nominalIssuePricePerGram: 5000,
      totalGramsHeld: 200, // Nominal = 10,00,000
      annualCouponRatePercent: 2.5,
      investorTaxSlabPercent: 30,
    });

    expect(res.nominalTotalInvestmentValue).toBe(1000000);
    expect(res.semiAnnualGrossCreditAmount).toBe(12500); // 1.25% of 10L
    expect(res.annualTotalGrossCreditAmount).toBe(25000); // 2.5% of 10L
    expect(res.statutoryTdsRatePercent).toBe(0);
    expect(res.tdsDeductedAtSource).toBe(0);
    expect(res.netBankCreditReceived).toBe(25000);
    expect(res.isTaxableInHandsOfInvestor).toBe(true);
  });
});

