import { comparePomisVsScss, POMIS_MAX_SINGLE_INR } from '../lib/pomisVsScssComparator';

describe('comparePomisVsScss (Feature 129)', () => {
  it('correctly compares ₹9,00,000 in POMIS (7.4% monthly) vs SCSS (8.2% quarterly)', () => {
    const report = comparePomisVsScss({
      depositAmountInr: 900000,
      pomisInterestRatePct: 7.4,
      scssInterestRatePct: 8.2,
      investorAgeYears: 65,
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleForScss).toBe(true);
    expect(report.pomis.depositAmountInr).toBe(900000);
    expect(report.pomis.annualGrossInterestInr).toBe(66600);
    expect(report.pomis.payoutPerPeriodInr).toBe(5550); // ₹5,550/mo

    expect(report.scss.annualGrossInterestInr).toBe(73800);
    expect(report.scss.payoutPerPeriodInr).toBe(18450); // ₹18,450/quarter
    expect(report.annualInterestLeadInr).toBe(7200); // 73800 - 66600
    expect(report.scss.section80cEligible).toBe(true);
    expect(report.scss.section80cTaxSavedInr).toBe(Math.round(150000 * 0.312));
  });

  it('caps POMIS deposit to single account ceiling of ₹9,00,000', () => {
    const report = comparePomisVsScss({
      depositAmountInr: 1200000,
    });
    expect(report.pomis.depositAmountInr).toBe(POMIS_MAX_SINGLE_INR);
  });
});

