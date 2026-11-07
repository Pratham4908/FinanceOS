import { evaluatePpfDeceasedClaim } from '../lib/ppfDeceasedClaimSettlementRules';

describe('Feature 285: PPF Deceased Account Settlement Rules (Rule 14)', () => {
  it('confirms immediate closure, 0% tax, and POSA 4% interest accrual till settlement', () => {
    const res = evaluatePpfDeceasedClaim({
      standingCreditBalance: 1500000,
      dateOfDeath: '2024-01-01',
      dateOfClaimSettlement: '2024-04-01', // ~90 days
      hasRegisteredNominee: true,
      claimantType: 'REGISTERED_NOMINEE',
      ppfBaseRatePercent: 7.1,
    });

    expect(res.isImmediateClosureMandatory).toBe(true);
    expect(res.canNomineeContinueAccount).toBe(false);
    expect(res.isEntirePayoutTaxFreeSec10_11).toBe(true);
    expect(res.isShieldedFromCourtAttachment).toBe(true);
    expect(res.postDemisePosaInterestAccrual).toBeGreaterThan(14000); // 4% for 91 days
    expect(res.totalNetSettlementPayable).toBeGreaterThan(1514000);
    expect(res.requiredSettlementForm).toBe('FORM_G_OR_FORM_2');
  });
});

