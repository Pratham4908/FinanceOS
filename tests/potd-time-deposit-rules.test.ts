import { evaluatePotdRules } from '../lib/potdTimeDepositRules';

describe('Feature 262: Post Office Time Deposit Rules', () => {
  it('blocks premature closure under 6 months under Rule 8(1)', () => {
    const res = evaluatePotdRules({
      depositAmount: 100000,
      tenureYears: 5,
      tdInterestRatePercent: 7.5,
      monthsActiveBeforeClosure: 4,
      isSection80cClaimed: true,
    });

    expect(res.isPrematureClosurePermitted).toBe(false);
    expect(res.totalPayoutAmount).toBe(0);
    expect(res.complianceGuidance).toContain('Rule 8(1) Absolute Lock-in');
  });

  it('downgrades to POSA 4% rate for exits between 6 and 12 months', () => {
    const res = evaluatePotdRules({
      depositAmount: 200000,
      tenureYears: 5,
      tdInterestRatePercent: 7.5,
      monthsActiveBeforeClosure: 9,
      isSection80cClaimed: false,
    });

    expect(res.isPrematureClosurePermitted).toBe(true);
    expect(res.effectiveInterestRatePercent).toBe(4.0);
    expect(res.interestPenaltyAmountDeducted).toBeGreaterThan(0);
  });

  it('applies 2% penalty reduction after 1 year and flags 80C clawback', () => {
    const res = evaluatePotdRules({
      depositAmount: 150000,
      tenureYears: 5,
      tdInterestRatePercent: 7.5,
      monthsActiveBeforeClosure: 36, // 3 years
      isSection80cClaimed: true,
    });

    expect(res.isPrematureClosurePermitted).toBe(true);
    expect(res.effectiveInterestRatePercent).toBe(5.5); // 7.5 - 2%
    expect(res.section80cReversalWarning).toContain('Section 80C Clawback');
  });
});

