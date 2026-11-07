/**
 * Feature 285: Public Provident Fund (PPF) Deceased Account Claim Settlement Rules (Rule 14)
 * Reference: Public Provident Fund Scheme 2019, Rule 14; Section 10(11) of Income Tax Act 1961.
 */

export interface PpfDeceasedClaimInput {
  standingCreditBalance: number; // e.g. ₹12,00,000
  dateOfDeath: string; // YYYY-MM-DD
  dateOfClaimSettlement: string; // YYYY-MM-DD
  hasRegisteredNominee: boolean;
  claimantType: 'REGISTERED_NOMINEE' | 'LEGAL_HEIR_WITH_SUCCESSION_CERTIFICATE';
  ppfBaseRatePercent?: number; // 7.1% p.a.
}

export interface PpfDeceasedClaimResult {
  isImmediateClosureMandatory: boolean; // True under Rule 14(1)
  canNomineeContinueAccount: boolean; // Strictly False
  preDemisePpfInterestAccrual: number;
  postDemisePosaInterestAccrual: number; // 4.0% POSA rate from month of demise till payout
  totalNetSettlementPayable: number;
  isEntirePayoutTaxFreeSec10_11: boolean; // 100% Tax-Free
  isShieldedFromCourtAttachment: boolean; // Yes, statutory protection
  requiredSettlementForm: 'FORM_G_OR_FORM_2' | 'FORM_H_WITH_LEGAL_HEIR_AFFIDAVIT';
  complianceGuidance: string;
}

const POSA_RATE_PERCENT = 4.0; // Post Office Savings Account rate

export function evaluatePpfDeceasedClaim(input: PpfDeceasedClaimInput): PpfDeceasedClaimResult {
  const {
    standingCreditBalance,
    dateOfDeath,
    dateOfClaimSettlement,
    hasRegisteredNominee,
    claimantType,
    ppfBaseRatePercent = 7.1,
  } = input;

  const deathTime = new Date(dateOfDeath).getTime();
  const settlementTime = new Date(dateOfClaimSettlement).getTime();
  const daysPostDemise = Math.max(0, Math.floor((settlementTime - deathTime) / (1000 * 60 * 60 * 24)));

  // Rule 14(3): Post-demise interest is at Post Office Savings Account rate (4.0% p.a.)
  const posaDailyRate = POSA_RATE_PERCENT / 100 / 365;
  const postDemiseInterest = Math.round(standingCreditBalance * posaDailyRate * daysPostDemise);

  const totalSettlement = standingCreditBalance + postDemiseInterest;

  const formRequired =
    hasRegisteredNominee && claimantType === 'REGISTERED_NOMINEE'
      ? 'FORM_G_OR_FORM_2'
      : 'FORM_H_WITH_LEGAL_HEIR_AFFIDAVIT';

  return {
    isImmediateClosureMandatory: true,
    canNomineeContinueAccount: false,
    preDemisePpfInterestAccrual: 0, // already included in standing balance
    postDemisePosaInterestAccrual: postDemiseInterest,
    totalNetSettlementPayable: totalSettlement,
    isEntirePayoutTaxFreeSec10_11: true,
    isShieldedFromCourtAttachment: true,
    requiredSettlementForm: formRequired,
    complianceGuidance: `Rule 14 PPF Demise Settlement: Account closed upon death of subscriber. Continuation is strictly prohibited. Payout of ₹${totalSettlement.toLocaleString()} (Principal ₹${standingCreditBalance.toLocaleString()} + post-demise POSA interest ₹${postDemiseInterest.toLocaleString()} for ${daysPostDemise} days) is 100% TAX-FREE under Section 10(11) and immune from court attachment.`,
  };
}

