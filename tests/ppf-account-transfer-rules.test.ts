import { evaluatePpfTransferRules } from '../lib/ppfAccountTransferRules';

describe('Feature 275: PPF Account Transfer Rules (Rule 12)', () => {
  it('confirms zero-fee transfer between Post Office and authorized banks while preserving seniority', () => {
    const res = evaluatePpfTransferRules({
      standingBalanceAmount: 750000,
      originalAccountOpeningYear: 2017,
      currentYear: 2024,
      originInstitution: 'POST_OFFICE',
      destinationInstitution: 'PUBLIC_SECTOR_BANK',
      isAuthorizedPpfAgencyBank: true,
      hasPendingPpfLoanOutstanding: false,
    });

    expect(res.isTransferPermitted).toBe(true);
    expect(res.statutoryTransferFeeAmount).toBe(0);
    expect(res.preservesOriginalOpeningDate).toBe(true);
    expect(res.effectiveMaturityYear).toBe(2032); // 2017 + 15
    expect(res.isPartialWithdrawalEligibilityPreserved).toBe(true);
    expect(res.requiredDocumentationList.length).toBeGreaterThan(3);
  });

  it('rejects transfer if destination bank branch is unauthorized for PPF operations', () => {
    const resUnauthorized = evaluatePpfTransferRules({
      standingBalanceAmount: 500000,
      originalAccountOpeningYear: 2020,
      currentYear: 2024,
      originInstitution: 'POST_OFFICE',
      destinationInstitution: 'PRIVATE_SECTOR_BANK',
      isAuthorizedPpfAgencyBank: false,
      hasPendingPpfLoanOutstanding: false,
    });

    expect(resUnauthorized.isTransferPermitted).toBe(false);
    expect(resUnauthorized.ineligibilityReason).toContain('not authorized by Reserve Bank of India');
  });
});

