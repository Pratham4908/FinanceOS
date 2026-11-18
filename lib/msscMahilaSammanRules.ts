/**
 * Feature 320: Mahila Samman Savings Certificate (MSSC) 7.5% Sovereign Compounding & Premature Exit Guard
 *
 * Statutory Reference:
 * - Mahila Samman Savings Certificate Scheme, 2023 (Ministry of Finance Notification G.S.R. 237(E) dated 27.03.2023).
 * - CBDT Notification No. 27/2023 dated 16.05.2023 (TDS Exemption under Section 194A).
 *
 * Key Statutory Rules:
 * 1. Eligible Depositor: A woman for herself, or a guardian on behalf of a minor girl.
 * 2. Deposit Limits: Minimum ₹1,000; Maximum ₹2,00,000 in aggregate across all MSSC accounts.
 * 3. 3-Month Cooling Interval: A minimum interval of 3 months must elapse between the opening
 *    of a first account and any subsequent account.
 * 4. Tenure: Exactly 2 years from the date of opening.
 * 5. Interest Rate: 7.5% per annum, compounded quarterly.
 * 6. Partial Withdrawal: Up to 40% of eligible balance allowed after 1 year (Rule 8).
 * 7. Premature Closure (Rule 9):
 *    - Not allowed before 6 months.
 *    - After 6 months for any reason: Interest paid at 5.5% p.a. (2% penalty).
 *    - On death / life-threatening medical emergencies: Full 7.5% p.a. paid.
 * 8. Tax Treatment: Interest taxable under Income from Other Sources; exempt from Section 194A TDS.
 */

export interface MsscDepositInput {
  depositAmount: number;
  existingMsscTotalDeposits: number; // Aggregate ceiling ₹2,00,000
  monthsElapsedSinceLastAccount: number; // Must be >= 3 months if opening 2nd account
  isWomanOrMinorGirl: boolean;
  monthsHeldAtExit: number; // Up to 24 months
  exitType: 'NORMAL_MATURITY_24M' | 'COMPASSIONATE_MEDICAL_OR_DEATH' | 'VOLUNTARY_PREMATURE_AFTER_6M';
  partialWithdrawalAfter1Year?: number; // Max 40% of balance
}

export interface MsscResult {
  isValidAccount: boolean;
  rejectionReason?: string;
  depositAmount: number;
  effectiveAnnualRate: number; // 7.5% or 5.5%
  compoundingFrequency: 'QUARTERLY';
  maturityAmount: number;
  interestEarned: number;
  maxAllowablePartialWithdrawal: number;
  tdsDeducted: number; // Always 0 per CBDT Notification 27/2023
  notes: string[];
}

export function calculateMsscInvestment(input: MsscDepositInput): MsscResult {
  const notes: string[] = [];

  // Rule 1: Depositor eligibility
  if (!input.isWomanOrMinorGirl) {
    return {
      isValidAccount: false,
      rejectionReason: 'MSSC is exclusively restricted to female citizens or minor girls through a guardian.',
      depositAmount: 0,
      effectiveAnnualRate: 0,
      compoundingFrequency: 'QUARTERLY',
      maturityAmount: 0,
      interestEarned: 0,
      maxAllowablePartialWithdrawal: 0,
      tdsDeducted: 0,
      notes: ['Ineligible depositor.'],
    };
  }

  // Rule 2: Minimum and Maximum deposit ceiling
  const totalAfterDeposit = input.existingMsscTotalDeposits + input.depositAmount;
  if (input.depositAmount < 1000) {
    return {
      isValidAccount: false,
      rejectionReason: 'Minimum deposit is ₹1,000 (in multiples of ₹100).',
      depositAmount: input.depositAmount,
      effectiveAnnualRate: 0,
      compoundingFrequency: 'QUARTERLY',
      maturityAmount: 0,
      interestEarned: 0,
      maxAllowablePartialWithdrawal: 0,
      tdsDeducted: 0,
      notes: ['Below minimum deposit threshold.'],
    };
  }

  if (totalAfterDeposit > 200000) {
    return {
      isValidAccount: false,
      rejectionReason: `Aggregate MSSC holdings cannot exceed ₹2,00,000 ceiling. Current holdings + new deposit = ₹${totalAfterDeposit.toLocaleString('en-IN')}.`,
      depositAmount: input.depositAmount,
      effectiveAnnualRate: 0,
      compoundingFrequency: 'QUARTERLY',
      maturityAmount: 0,
      interestEarned: 0,
      maxAllowablePartialWithdrawal: 0,
      tdsDeducted: 0,
      notes: ['Exceeds ₹2,00,000 statutory cap across all accounts.'],
    };
  }

  // Rule 3: 3-month gap between accounts
  if (input.existingMsscTotalDeposits > 0 && input.monthsElapsedSinceLastAccount < 3) {
    return {
      isValidAccount: false,
      rejectionReason:
        'A mandatory interval of 3 months must elapse between the opening of the first account and any subsequent MSSC account.',
      depositAmount: input.depositAmount,
      effectiveAnnualRate: 0,
      compoundingFrequency: 'QUARTERLY',
      maturityAmount: 0,
      interestEarned: 0,
      maxAllowablePartialWithdrawal: 0,
      tdsDeducted: 0,
      notes: ['Failed 3-month statutory waiting interval between accounts.'],
    };
  }

  // Determine rate and tenure
  let rate = 0.075; // 7.5%
  let months = Math.min(24, Math.max(1, input.monthsHeldAtExit));

  if (input.exitType === 'VOLUNTARY_PREMATURE_AFTER_6M') {
    if (months < 6) {
      return {
        isValidAccount: false,
        rejectionReason: 'Voluntary premature closure is strictly prohibited before completion of 6 months.',
        depositAmount: input.depositAmount,
        effectiveAnnualRate: 0,
        compoundingFrequency: 'QUARTERLY',
        maturityAmount: 0,
        interestEarned: 0,
        maxAllowablePartialWithdrawal: 0,
        tdsDeducted: 0,
        notes: ['Premature exit attempted before 6 months lock-in.'],
      };
    }
    rate = 0.055; // 5.5% (2% penalty)
    notes.push('Voluntary premature exit after 6 months: Interest discounted by 2% penalty to 5.5% p.a.');
  } else if (input.exitType === 'COMPASSIONATE_MEDICAL_OR_DEATH') {
    notes.push('Compassionate exit (medical/death): Full 7.5% interest paid without penalty.');
  } else {
    months = 24;
    notes.push('Full 2-Year maturity reached at 7.5% p.a. quarterly compounded.');
  }

  // Quarterly compounding: A = P * (1 + r/4)^(4 * (months/12))
  const quarters = months / 3;
  const maturityAmount = Math.round(input.depositAmount * Math.pow(1 + rate / 4, quarters));
  const interestEarned = maturityAmount - input.depositAmount;

  // Partial withdrawal eligibility: After 12 months, max 40%
  const maxAllowablePartialWithdrawal = months >= 12 ? Math.round(maturityAmount * 0.4) : 0;

  notes.push('TDS Status: 0% TDS deducted under Section 194A per CBDT Notification No. 27/2023.');
  notes.push('Income Tax: Interest is taxable under Income from Other Sources at taxpayer slab rate.');

  return {
    isValidAccount: true,
    depositAmount: input.depositAmount,
    effectiveAnnualRate: rate * 100,
    compoundingFrequency: 'QUARTERLY',
    maturityAmount,
    interestEarned,
    maxAllowablePartialWithdrawal,
    tdsDeducted: 0,
    notes,
  };
}
