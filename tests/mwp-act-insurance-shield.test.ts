import { evaluateMwpActProtection } from '../lib/mwpActInsuranceShield';

describe('MWP Act 1874 Creditor Shield Engine', () => {
  it('confirms 100% creditor attachment immunity under Section 6 MWP Act', () => {
    const report = evaluateMwpActProtection({
      sumAssuredInr: 20000000,
      beneficiaryStructure: 'WIFE_AND_CHILDREN_JOINT',
      hasExistingBusinessOrPersonalLiabilities: true,
      totalOutstandingDebtsInr: 8000000,
    });

    expect(report.isCreditorAttachmentImmune).toBe(true);
    expect(report.courtAttachmentRiskLevel).toBe('ZERO_RISK_STATUTORY_SHIELD');
    expect(report.irrevocableTrustEstablished).toBe(true);
    expect(report.protectedFamilyWealthInr).toBe(20000000);
    expect(report.potentialDebtAttachmentDefendedInr).toBe(8000000);
  });
});
