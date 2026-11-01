import { calculatePmvvyPension, PMVVY_MAX_PURCHASE_PRICE_INR } from '../lib/pmvvyPensionCalculator';

describe('calculatePmvvyPension (Feature 126)', () => {
  it('correctly calculates monthly pension for ₹15 Lakhs max purchase price at 7.4%', () => {
    const report = calculatePmvvyPension({
      purchasePriceInr: 1500000,
      pensionFrequency: 'MONTHLY',
      seniorCitizenAgeYears: 65,
    });

    expect(report.isEligibleAge).toBe(true);
    expect(report.purchasePriceInr).toBe(1500000);
    expect(report.annualTotalPensionInr).toBe(111000);
    expect(report.pensionAmountPerPeriodInr).toBe(9250); // ₹9,250 per month
    expect(report.maturityRefundInr).toBe(1500000);
    expect(report.prematureSurrenderRefundInr).toBe(1470000); // 98%
    expect(report.governmentSovereignGuarantee).toContain('100% guaranteed by Ministry of Finance');
  });

  it('caps deposit at statutory ceiling ₹15,00,000', () => {
    const report = calculatePmvvyPension({
      purchasePriceInr: 2500000,
    });
    expect(report.purchasePriceInr).toBe(PMVVY_MAX_PURCHASE_PRICE_INR);
  });
});

