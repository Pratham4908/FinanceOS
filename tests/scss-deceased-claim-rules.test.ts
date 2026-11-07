import { evaluateScssDeceasedClaim } from '../lib/scssDeceasedClaimRules';

describe('Feature 256: SCSS Joint Account Demise Rules', () => {
  it('allows spouse to continue joint account within ₹30L cap', () => {
    const res = evaluateScssDeceasedClaim({
      depositAmount: 1000000,
      quarterlyInterestRatePercent: 8.2,
      dateOfAccountOpening: '2023-01-01',
      dateOfDemise: '2024-01-01',
      dateOfClaimSettlement: '2024-03-01',
      accountType: 'JOINT_WITH_SPOUSE',
      isSpouseClaimant: true,
      spouseAgeAtDemise: 62,
      spouseExistingScssBalance: 1500000,
      electsToContinueAccountAsSpouse: true,
    });

    expect(res.canSpouseContinueAccount).toBe(true);
    expect(res.isAccountClosedOnDemise).toBe(false);
    expect(res.prematureDeductionPenaltyWaived).toBe(true);
  });

  it('rejects spouse continuation if combined balance exceeds ₹30L and waives premature penalty on closure', () => {
    const res = evaluateScssDeceasedClaim({
      depositAmount: 2000000,
      quarterlyInterestRatePercent: 8.2,
      dateOfAccountOpening: '2023-01-01',
      dateOfDemise: '2023-07-01',
      dateOfClaimSettlement: '2023-10-01',
      accountType: 'JOINT_WITH_SPOUSE',
      isSpouseClaimant: true,
      spouseAgeAtDemise: 62,
      spouseExistingScssBalance: 1500000, // 20L + 15L = 35L > 30L
      electsToContinueAccountAsSpouse: false,
    });

    expect(res.canSpouseContinueAccount).toBe(false);
    expect(res.isAccountClosedOnDemise).toBe(true);
    expect(res.prematureDeductionPenaltyWaived).toBe(true);
    expect(res.totalPayableToNomineeOrSpouse).toBeGreaterThan(2000000);
  });
});

