/**
 * Feature 350: Mahila Samman Savings Certificate (MSSC) Premature Partial Withdrawal & Emergency Closure Sentinel
 *
 * Statutory References:
 * - Mahila Samman Savings Certificate Scheme, 2023 (Notification G.S.R. 237(E) dated 31.03.2023).
 * - National Savings Schemes Circulars on 2-Year MSSC Exit & Withdrawal Provisions.
 *
 * Key Statutory Rules:
 * 1. 40% Partial Withdrawal Facility (Paragraph 7):
 *    - Account holder may withdraw up to maximum 40% of the eligible balance after completion of 1 YEAR
 *      from the date of opening of the account.
 *    - Only ONE withdrawal is permitted during the 2-year tenure.
 * 2. Premature Account Closure Rules (Paragraph 8):
 *    - Voluntary Discretionary Closure: Allowed after 6 MONTHS from opening date.
 *      Penalty: Interest rate is docked by 200 bps (paid at 5.5% p.a. instead of 7.5% p.a. quarterly compounded).
 *    - Prior to 6 Months: Voluntary closure is strictly barred by post office / authorized bank.
 * 3. 100% Full-Interest Emergency Closure Immunity:
 *    - Permitted at ANY time without 6-month wait or 2% penal deduction in case of:
 *      (a) Death of account holder, or
 *      (b) Life-threatening medical emergency / disease of account holder or guardian.
 *      Full 7.5% sovereign quarterly compounded interest is paid in full.
 */

export type MsscActionType = 'PARTIAL_WITHDRAWAL_40_PERCENT' | 'PREMATURE_ACCOUNT_CLOSURE';
export type MsscClosureReason =
  | 'VOLUNTARY_PREMATURE_EXIT'
  | 'DEMISE_OF_ACCOUNT_HOLDER'
  | 'LIFE_THREATENING_MEDICAL_EMERGENCY';

export interface MsscExitInput {
  initialPrincipalDeposit: number; // Max ₹2,00,000
  actionType: MsscActionType;
  monthsElapsedSinceOpening: number; // e.g. 8 months, 14 months
  requestedWithdrawalAmount?: number;
  closureReason?: MsscClosureReason;
  statutoryBaseRatePercent?: number; // 7.5%
}

export interface MsscExitResult {
  isPermitted: boolean;
  disqualificationReason?: string;
  actionSummary: string;
  principalConsidered: number;
  maximumPermissibleWithdrawal: number;
  approvedWithdrawalAmount: number;
  remainingCorpusInMssc: number;
  applicableCompoundingRatePercent: number; // 7.5% or 5.5%
  is2PercentPenalDeductionApplied: boolean;
  finalClosurePayoutAmount: number;
  notes: string[];
}

export const MSSC_MAX_DEPOSIT = 200000; // ₹2 Lakhs
export const MSSC_STATUTORY_RATE = 0.075; // 7.5%
export const MSSC_PENAL_RATE = 0.055; // 5.5% (7.5% - 2%)

export function calculateMsscExitStatus(input: MsscExitInput): MsscExitResult {
  const notes: string[] = [];
  const principal = Math.max(0, Math.min(input.initialPrincipalDeposit, MSSC_MAX_DEPOSIT));
  const months = Math.max(0, input.monthsElapsedSinceOpening);
  const baseRate = input.statutoryBaseRatePercent
    ? input.statutoryBaseRatePercent / 100
    : MSSC_STATUTORY_RATE;

  // Case 1: Partial Withdrawal
  if (input.actionType === 'PARTIAL_WITHDRAWAL_40_PERCENT') {
    if (months < 12) {
      return {
        isPermitted: false,
        disqualificationReason: `Account has been active for only ${months} months. Paragraph 7 strictly mandates completion of 1 year (12 months) before partial withdrawal can be exercised.`,
        actionSummary: 'PARTIAL WITHDRAWAL DISALLOWED (< 1 YEAR)',
        principalConsidered: principal,
        maximumPermissibleWithdrawal: 0,
        approvedWithdrawalAmount: 0,
        remainingCorpusInMssc: principal,
        applicableCompoundingRatePercent: 7.5,
        is2PercentPenalDeductionApplied: false,
        finalClosurePayoutAmount: 0,
        notes: ['Wait until 12 completed months to unlock 40% partial liquidity.'],
      };
    }

    // After 1 year, balance has grown with 7.5% quarterly compounding
    // Compound formula: A = P * (1 + r/4)^(4 * t)
    const quartersElapsed = Math.floor(months / 3);
    const balanceAtTimeOfWithdrawal =
      principal * Math.pow(1 + baseRate / 4, quartersElapsed);

    const maxAllowed = balanceAtTimeOfWithdrawal * 0.40;
    const requested = input.requestedWithdrawalAmount
      ? Math.min(input.requestedWithdrawalAmount, maxAllowed)
      : maxAllowed;

    const remaining = balanceAtTimeOfWithdrawal - requested;

    notes.push(
      `Eligible for 40% liquidity after 1 year. Maximum permissible withdrawal: ₹${Math.round(maxAllowed).toLocaleString('en-IN')}.`,
    );
    notes.push(
      `Approved withdrawal: ₹${Math.round(requested).toLocaleString('en-IN')}. Remaining balance continues compounding at ${(baseRate * 100).toFixed(1)}% p.a.`,
    );

    return {
      isPermitted: true,
      actionSummary: '40% PARTIAL WITHDRAWAL APPROVED',
      principalConsidered: principal,
      maximumPermissibleWithdrawal: Math.round(maxAllowed),
      approvedWithdrawalAmount: Math.round(requested),
      remainingCorpusInMssc: Math.round(remaining),
      applicableCompoundingRatePercent: 7.5,
      is2PercentPenalDeductionApplied: false,
      finalClosurePayoutAmount: 0,
      notes,
    };
  }

  // Case 2: Premature Account Closure
  const reason = input.closureReason || 'VOLUNTARY_PREMATURE_EXIT';

  if (reason === 'DEMISE_OF_ACCOUNT_HOLDER' || reason === 'LIFE_THREATENING_MEDICAL_EMERGENCY') {
    // Exempt from 6-month wait and 2% penalty
    const quarters = Math.max(1, Math.floor(months / 3));
    const finalPayout = principal * Math.pow(1 + baseRate / 4, quarters);

    notes.push(
      'Emergency / Compassionate Ground Verified: Full 7.5% quarterly compounded sovereign interest granted with ZERO penal deduction.',
    );
    notes.push('Exempt from 6-month lock-in restriction under Paragraph 8(1).');

    return {
      isPermitted: true,
      actionSummary: 'EMERGENCY CLOSURE APPROVED (FULL 7.5% INTEREST)',
      principalConsidered: principal,
      maximumPermissibleWithdrawal: 0,
      approvedWithdrawalAmount: 0,
      remainingCorpusInMssc: 0,
      applicableCompoundingRatePercent: 7.5,
      is2PercentPenalDeductionApplied: false,
      finalClosurePayoutAmount: Math.round(finalPayout),
      notes,
    };
  }

  // Voluntary exit: Must be >= 6 months
  if (months < 6) {
    return {
      isPermitted: false,
      disqualificationReason: `Voluntary premature closure is legally prohibited before 6 months from opening under Paragraph 8(3). Elapsed: ${months} months.`,
      actionSummary: 'VOLUNTARY CLOSURE BARRED (< 6 MONTHS)',
      principalConsidered: principal,
      maximumPermissibleWithdrawal: 0,
      approvedWithdrawalAmount: 0,
      remainingCorpusInMssc: principal,
      applicableCompoundingRatePercent: 7.5,
      is2PercentPenalDeductionApplied: false,
      finalClosurePayoutAmount: 0,
      notes: ['Discretionary exit unlocks after month 6 with 2% interest reduction.'],
    };
  }

  // Permitted voluntary closure with 2% penal rate cut (5.5% p.a.)
  const quarters = Math.max(1, Math.floor(months / 3));
  const penalRate = MSSC_PENAL_RATE;
  const penalPayout = principal * Math.pow(1 + penalRate / 4, quarters);
  const normalPayout = principal * Math.pow(1 + baseRate / 4, quarters);
  const interestLoss = normalPayout - penalPayout;

  notes.push(
    `Voluntary exit after ${months} months permitted. Interest rate reduced by 200 bps to 5.5% p.a. quarterly compounded under Paragraph 8(3).`,
  );
  notes.push(
    `Penal rate reduction cost: ₹${Math.round(interestLoss).toLocaleString('en-IN')} forfeited.`,
  );

  return {
    isPermitted: true,
    actionSummary: 'PREMATURE CLOSURE APPROVED (5.5% PENAL RATE)',
    principalConsidered: principal,
    maximumPermissibleWithdrawal: 0,
    approvedWithdrawalAmount: 0,
    remainingCorpusInMssc: 0,
    applicableCompoundingRatePercent: 5.5,
    is2PercentPenalDeductionApplied: true,
    finalClosurePayoutAmount: Math.round(penalPayout),
    notes,
  };
}
