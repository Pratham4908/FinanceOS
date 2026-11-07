import { compareScssVsNsc } from '../lib/scssVsNscComparisonEngine';

describe('Feature 268: SCSS vs NSC Comparison Engine', () => {
  it('recommends SCSS for eligible senior citizens seeking quarterly income', () => {
    const res = compareScssVsNsc({
      investmentAmount: 1000000,
      investorAge: 64,
      investorTaxSlabPercent: 20,
      hasExhaustedSection80cLimit: true,
    });

    expect(res.investorEligibleForScss).toBe(true);
    expect(res.scss.annualInterestRatePercent).toBe(8.2);
    expect(res.nsc.annualInterestRatePercent).toBe(7.7);
    expect(res.recommendedScheme).toBe('SCSS');
  });

  it('routes to NSC for non-seniors and advises split for amounts exceeding ₹30L', () => {
    const resUnder60 = compareScssVsNsc({
      investmentAmount: 1000000,
      investorAge: 45,
      investorTaxSlabPercent: 30,
      hasExhaustedSection80cLimit: false,
    });
    expect(resUnder60.investorEligibleForScss).toBe(false);
    expect(resUnder60.recommendedScheme).toBe('NSC');

    const resOver30L = compareScssVsNsc({
      investmentAmount: 4000000,
      investorAge: 65,
      investorTaxSlabPercent: 30,
      hasExhaustedSection80cLimit: false,
    });
    expect(resOver30L.recommendedScheme).toBe('BALANCED_SPLIT');
  });
});

