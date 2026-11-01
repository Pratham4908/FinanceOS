import { calculateStpVolatilityDampener } from '../lib/stpVolatilityDampener';

describe('calculateStpVolatilityDampener (Feature 151)', () => {
  it('correctly models 12-month STP of ₹12,00,000 from 6.75% liquid fund to equity', () => {
    const report = calculateStpVolatilityDampener({
      initialLumpSumInr: 1200000,
      monthlyTransferAmountInr: 100000,
      liquidFundAnnualYieldPct: 6.75,
      equityExpectedAnnualReturnPct: 12.0,
      investorTaxSlabPct: 30,
    });

    expect(report.initialLumpSumInr).toBe(1200000);
    expect(report.stpDurationMonths).toBe(12);
    expect(report.liquidFundInterestEarnedGrossInr).toBeGreaterThan(40000); // ~₹43,000 gross interest
    expect(report.netLiquidYieldBufferInr).toBeGreaterThan(25000); // Net ~₹30,000 post tax
    expect(report.projectedEquityCorpusAtStpEndInr).toBeGreaterThan(1250000);
    expect(report.volatilityDampeningBenefit).toContain('Shields 100% of capital');
  });
});
