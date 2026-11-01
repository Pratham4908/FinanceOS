import { calculateMfTaxationBudget2024, BUDGET_2024_EQUITY_LTCG_EXEMPTION_INR } from '../lib/mfTaxationBudget2024';

describe('Mutual Fund Taxation Post-Finance Act 2024 Engine', () => {
  it('applies 12.5% LTCG with ₹1.25L exemption on equity mutual funds held > 12 months', () => {
    const report = calculateMfTaxationBudget2024({
      mfCategory: 'EQUITY_ORIENTED_OVER_65_PCT',
      purchaseValueInr: 500000,
      redemptionValueInr: 750000, // Gain = ₹2,50,000
      holdingPeriodMonths: 18,
      alreadyUtilizedLtcgExemptionInr: 0,
      investorTaxSlabPct: 30,
    });

    expect(report.grossCapitalGainInr).toBe(250000);
    expect(report.isLongTermCapitalGain).toBe(true);
    expect(report.eligibleExemptionSection112AInr).toBe(BUDGET_2024_EQUITY_LTCG_EXEMPTION_INR); // 1,25,000
    expect(report.taxableCapitalGainInr).toBe(125000); // 250000 - 125000
    // Tax = 125,000 * 0.125 * 1.04 = 16,250
    expect(report.netTaxPayableInr).toBe(16250);
    expect(report.statutoryTaxRatePct).toBe(12.5);
  });

  it('taxes specified debt funds at slab rate under Section 50AA regardless of holding duration', () => {
    const report = calculateMfTaxationBudget2024({
      mfCategory: 'SPECIFIED_DEBT_SEC_50AA',
      purchaseValueInr: 300000,
      redemptionValueInr: 360000, // Gain = 60,000
      holdingPeriodMonths: 36, // Even if held 3 years
      investorTaxSlabPct: 30,
    });

    expect(report.isLongTermCapitalGain).toBe(false);
    expect(report.applicableTaxSection).toContain('Section 50AA');
    expect(report.netTaxPayableInr).toBe(Math.round(60000 * 0.30 * 1.04));
  });

  it('applies 20% STCG on equity funds held <= 12 months under Section 111A', () => {
    const report = calculateMfTaxationBudget2024({
      mfCategory: 'EQUITY_ORIENTED_OVER_65_PCT',
      purchaseValueInr: 100000,
      redemptionValueInr: 150000, // Gain = 50,000
      holdingPeriodMonths: 8,
    });

    expect(report.isLongTermCapitalGain).toBe(false);
    expect(report.statutoryTaxRatePct).toBe(20.0);
    // Tax = 50,000 * 0.20 * 1.04 = 10,400
    expect(report.netTaxPayableInr).toBe(10400);
  });
});
