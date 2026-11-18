import {
  calculateNss87Exit,
  SECTION_194EE_THRESHOLD,
} from '../lib/nss87Section80ccaRules';

describe('Feature 329: National Savings Scheme (NSS-87) Section 80CCA Exit Engine', () => {
  it('taxes 100% of lifetime withdrawal as deemed income and deducts 20% Section 194EE TDS', () => {
    const res = calculateNss87Exit({
      isOriginalDepositorAlive: true,
      principalAmountWithdrawn: 100000,
      accruedInterestWithdrawn: 150000,
      hasFurnishedForm15Gor15H: false,
      hasValidPan: true,
      depositorMarginalTaxRate: 0.3,
    });

    expect(res.totalGrossPayout).toBe(250000);
    expect(res.isFullyTaxExemptOnDeath).toBe(false);
    expect(res.deemedTaxableIncome).toBe(250000);
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsDeducted).toBe(50000); // 20% of 250k
    expect(res.netCashReceived).toBe(200000);
  });

  it('completely exempts NSS-87 corpus paid to legal heirs on depositor death with 0% TDS', () => {
    const res = calculateNss87Exit({
      isOriginalDepositorAlive: false, // Deceased depositor
      principalAmountWithdrawn: 200000,
      accruedInterestWithdrawn: 300000,
      hasFurnishedForm15Gor15H: false,
      hasValidPan: true,
      depositorMarginalTaxRate: 0.3,
    });

    expect(res.totalGrossPayout).toBe(500000);
    expect(res.isFullyTaxExemptOnDeath).toBe(true);
    expect(res.deemedTaxableIncome).toBe(0);
    expect(res.tdsDeducted).toBe(0);
    expect(res.netCashReceived).toBe(500000);
    expect(res.estTaxLiabilityAtSlabRate).toBe(0);
  });

  it('waives Section 194EE TDS when valid Form 15G or 15H is submitted', () => {
    const res = calculateNss87Exit({
      isOriginalDepositorAlive: true,
      principalAmountWithdrawn: 50000,
      accruedInterestWithdrawn: 30000,
      hasFurnishedForm15Gor15H: true,
      hasValidPan: true,
      depositorMarginalTaxRate: 0.1,
    });

    expect(res.totalGrossPayout).toBe(80000);
    expect(res.tdsDeducted).toBe(0);
    expect(res.netCashReceived).toBe(80000);
  });

  it('exempts payouts under ₹2,500 threshold from TDS', () => {
    const res = calculateNss87Exit({
      isOriginalDepositorAlive: true,
      principalAmountWithdrawn: 1000,
      accruedInterestWithdrawn: 1200,
      hasFurnishedForm15Gor15H: false,
      hasValidPan: true,
      depositorMarginalTaxRate: 0.2,
    });

    expect(res.totalGrossPayout).toBe(2200);
    expect(res.tdsDeducted).toBe(0);
    expect(res.netCashReceived).toBe(2200);
  });
});
