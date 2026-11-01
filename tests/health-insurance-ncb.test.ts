import { evaluateHealthInsuranceNcb } from '../lib/healthInsuranceNcb';

describe('evaluateHealthInsuranceNcb (Feature 139)', () => {
  it('advises out-of-pocket payment when a small ₹10,000 claim destroys ₹2,00,000 of accumulated NCB coverage', () => {
    const report = evaluateHealthInsuranceNcb({
      baseSumInsuredInr: 1000000, // ₹10 Lakhs base
      claimFreeYearsConsecutive: 3, // 3 * 20% = 60% NCB (₹6 Lakhs bonus)
      annualNcbIncrementPct: 20,
      potentialClaimAmountInr: 10000, // minor claim
      ncbPenaltyPerClaimPct: 20, // 20% loss = ₹2,00,000 cover lost!
    });

    expect(report.currentAccumulatedNcbInr).toBe(600000);
    expect(report.totalCurrentCoverInr).toBe(1600000);
    expect(report.ncbLostIfClaimFiledInr).toBe(200000);
    expect(report.projectedCoverAfterClaimInr).toBe(1400000);
    expect(report.claimDecisionVerdict).toBe('PAY_OUT_OF_POCKET_PROTECT_NCB');
    expect(report.irdaiPortabilityRight).toContain('100% portable when switching insurers');
  });

  it('advises filing claim for major hospitalizations', () => {
    const report = evaluateHealthInsuranceNcb({
      baseSumInsuredInr: 1000000,
      claimFreeYearsConsecutive: 3,
      potentialClaimAmountInr: 250000, // major surgery
    });

    expect(report.claimDecisionVerdict).toBe('FILE_INSURANCE_CLAIM');
  });
});

