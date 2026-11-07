import { evaluateSgbCapitalLossSetoff } from '../lib/sgbCapitalLossSetoffRules';

describe('Feature 271: SGB Capital Loss Offsetting Rules', () => {
  it('allows STCL from exchange trading to offset both STCG and LTCG', () => {
    const res = evaluateSgbCapitalLossSetoff({
      secondaryMarketSalePriceTotal: 250000,
      originalPurchaseCostTotal: 300000, // Loss = 50,000
      holdingPeriodMonths: 8, // STCL
      isSaleViaStockExchangeSecondaryMarket: true,
      currentYearOtherStcg: 20000,
      currentYearOtherLtcg: 40000,
      isItrFiledOnOrBeforeDueDateSec139_1: true,
    });

    expect(res.isLossAdmissibleUnderIncomeTax).toBe(true);
    expect(res.lossType).toBe('SHORT_TERM_CAPITAL_LOSS');
    expect(res.lossSetOffAgainstStcg).toBe(20000);
    expect(res.lossSetOffAgainstLtcg).toBe(30000);
    expect(res.totalLossSetOffInCurrentAy).toBe(50000);
    expect(res.unabsorbedLossToCarryForward).toBe(0);
  });

  it('restricts LTCL strictly to LTCG and carries forward for 8 years if ITR filed timely', () => {
    const res = evaluateSgbCapitalLossSetoff({
      secondaryMarketSalePriceTotal: 300000,
      originalPurchaseCostTotal: 400000, // Loss = 1,00,000
      holdingPeriodMonths: 24, // LTCL
      isSaleViaStockExchangeSecondaryMarket: true,
      currentYearOtherStcg: 50000, // Cannot offset against STCG!
      currentYearOtherLtcg: 30000,
      isItrFiledOnOrBeforeDueDateSec139_1: true,
    });

    expect(res.lossType).toBe('LONG_TERM_CAPITAL_LOSS');
    expect(res.lossSetOffAgainstStcg).toBe(0); // Zero STCG offset
    expect(res.lossSetOffAgainstLtcg).toBe(30000);
    expect(res.unabsorbedLossToCarryForward).toBe(70000);
    expect(res.eligibleCarryForwardYears).toBe(8);
  });
});

