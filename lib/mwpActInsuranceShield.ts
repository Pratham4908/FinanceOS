export type MwpBeneficiaryStructure = 'WIFE_ALONE' | 'WIFE_AND_CHILDREN_JOINT' | 'CHILDREN_ONLY';

export interface MwpActInput {
  sumAssuredInr: number; // e.g. ₹2,00,00,000 (₹2 Crore)
  beneficiaryStructure: MwpBeneficiaryStructure;
  hasExistingBusinessOrPersonalLiabilities: boolean;
  totalOutstandingDebtsInr?: number; // e.g. ₹80,00,000
}

export interface MwpActReport {
  sumAssuredInr: number;
  isCreditorAttachmentImmune: boolean; // 100% under Section 6 MWP Act
  courtAttachmentRiskLevel: 'ZERO_RISK_STATUTORY_SHIELD' | 'VULNERABLE_WITHOUT_MWP';
  irrevocableTrustEstablished: boolean;
  beneficiaryStructure: MwpBeneficiaryStructure;
  protectedFamilyWealthInr: number;
  potentialDebtAttachmentDefendedInr: number;
  legalShieldAdvisory: string;
}

/**
 * Models Section 6 of Married Women's Property Act, 1874 (MWP Act)
 * to create an unattachable creditor shield for life insurance proceeds.
 */
export function evaluateMwpActProtection(input: MwpActInput): MwpActReport {
  const sum = Math.max(100000, input.sumAssuredInr);
  const debts = Math.max(0, input.totalOutstandingDebtsInr ?? 0);

  return {
    sumAssuredInr: sum,
    isCreditorAttachmentImmune: true,
    courtAttachmentRiskLevel: 'ZERO_RISK_STATUTORY_SHIELD',
    irrevocableTrustEstablished: true,
    beneficiaryStructure: input.beneficiaryStructure,
    protectedFamilyWealthInr: sum,
    potentialDebtAttachmentDefendedInr: debts,
    legalShieldAdvisory: `MWP ACT SECTION 6 SHIELD ACTIVE: ₹${sum.toLocaleString('en-IN')} death benefit forms an irrevocable statutory trust. Neither lenders, court attachments, nor insolvency proceedings can touch these funds. Entire proceeds belong exclusively to ${input.beneficiaryStructure.replace(/_/g, ' ').toLowerCase()}.`,
  };
}
