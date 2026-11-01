export interface ChargebackInput {
  disputedAmountInr: number;
  daysPassedSinceFraud: number;
  creditCardLimitInr: number;
  cardHolderSharedOtpOrPin: boolean; // Contributory negligence
}

export interface ChargebackReport {
  customerMaxLiabilityInr: number;
  bankMandatoryShadowCreditDueDays: number; // 10 working days under RBI circular
  zeroLiabilityStatus: boolean;
  statutoryCategory: 'ZERO_LIABILITY' | 'LIMITED_LIABILITY' | 'BOARD_APPROVED_LIABILITY' | 'CUSTOMER_NEGLIGENCE';
  escalationStage: string;
  rbiOmbudsmanEligibleDays: number;
  actionGuidance: string;
}

/**
 * Calculates RBI Limiting Liability of Customers in Unauthorised Electronic Transactions
 * (RBI/2017-18/15 DBR.No.Leg.BC.78/09.07.005/2017-18).
 */
export function evaluateRbiChargebackLiability(input: ChargebackInput): ChargebackReport {
  const disputed = Math.max(0, input.disputedAmountInr);
  const days = Math.max(0, input.daysPassedSinceFraud);
  const limit = Math.max(10000, input.creditCardLimitInr);

  if (input.cardHolderSharedOtpOrPin) {
    return {
      customerMaxLiabilityInr: disputed,
      bankMandatoryShadowCreditDueDays: 10,
      zeroLiabilityStatus: false,
      statutoryCategory: 'CUSTOMER_NEGLIGENCE',
      escalationStage: 'Internal Dispute Resolution / Cyber Crime Police Report (1930)',
      rbiOmbudsmanEligibleDays: 30,
      actionGuidance:
        'OTP sharing creates customer negligence presumption. File official FIR on cybercrime.gov.in (Helpline 1930) and dispute merchant authentication channel.',
    };
  }

  // Reporting within 3 working days = ZERO LIABILITY
  if (days <= 3) {
    return {
      customerMaxLiabilityInr: 0,
      bankMandatoryShadowCreditDueDays: 10,
      zeroLiabilityStatus: true,
      statutoryCategory: 'ZERO_LIABILITY',
      escalationStage: 'Bank must provision temporary shadow credit within 10 working days',
      rbiOmbudsmanEligibleDays: 30,
      actionGuidance:
        'Reported within 3 working days! Under RBI mandate, you have ZERO liability. Bank must credit disputed amount within 10 working days.',
    };
  }

  // Reporting between 4 to 7 working days = LIMITED LIABILITY
  if (days <= 7) {
    const cappedLiability = limit > 500000 ? 25000 : 10000;
    const finalLiability = Math.min(disputed, cappedLiability);

    return {
      customerMaxLiabilityInr: finalLiability,
      bankMandatoryShadowCreditDueDays: 10,
      zeroLiabilityStatus: false,
      statutoryCategory: 'LIMITED_LIABILITY',
      escalationStage: 'Principal Nodal Officer (PNO) / Banking Ombudsman',
      rbiOmbudsmanEligibleDays: 30,
      actionGuidance: `Reported in 4-7 days window. Your statutory liability is capped at ₹${finalLiability.toLocaleString('en-IN')} max under RBI guidelines.`,
    };
  }

  // After 7 working days
  return {
    customerMaxLiabilityInr: disputed,
    bankMandatoryShadowCreditDueDays: 10,
    zeroLiabilityStatus: false,
    statutoryCategory: 'BOARD_APPROVED_LIABILITY',
    escalationStage: 'RBI Banking Ombudsman (CMS Portal cms.rbi.org.in)',
    rbiOmbudsmanEligibleDays: 30,
    actionGuidance:
      'Reported after 7 days. Bank applies board policy. Escalate to Principal Nodal Officer and file with RBI Banking Ombudsman after 30 days if unresolved.',
  };
}

