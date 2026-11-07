import { evaluateSgbDematConversion } from '../lib/sgbDematConversionRules';

describe('Feature 260: SGB Demat Conversion & Liquidity Gateway', () => {
  it('confirms immediate exchange trading and pledging for Demat holdings', () => {
    const res = evaluateSgbDematConversion({
      numberOfUnitsGrams: 100,
      currentSecondaryMarketPricePerGram: 7500,
      holdingMode: 'DEMAT_NSDL_CDSL',
      dematAccountActiveWithMatchingPan: true,
      yearsElapsedSinceIssue: 3,
    });

    expect(res.isEligibleForImmediateExchangeTrading).toBe(true);
    expect(res.canPledgeForLoanOrTradingMargin).toBe(true);
    expect(res.estimatedPortfolioValue).toBe(750000);
    expect(res.liquidityWarning).toBeNull();
  });

  it('detects physical certificate lock and generates dematerialization steps', () => {
    const res = evaluateSgbDematConversion({
      numberOfUnitsGrams: 50,
      currentSecondaryMarketPricePerGram: 7500,
      holdingMode: 'PHYSICAL_CERTIFICATE_OF_HOLDING',
      dematAccountActiveWithMatchingPan: true,
      yearsElapsedSinceIssue: 2,
    });

    expect(res.isEligibleForImmediateExchangeTrading).toBe(false);
    expect(res.canDematerialize).toBe(true);
    expect(res.dematConversionSteps.length).toBeGreaterThan(2);
    expect(res.liquidityWarning).toContain('RBI premature redemption is locked');
  });
});

