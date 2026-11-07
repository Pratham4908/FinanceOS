/**
 * Feature 262: Post Office Time Deposit (POTD) 5-Year Tax-Saving Section 80C Lock-in & Premature Penalty Rule
 * Reference: National Savings Time Deposit Scheme 2019, Rule 7 & Rule 8; Section 80C(2)(xxi).
 */

export interface PotdInput {
  depositAmount: number; // e.g. ₹1,50,000
  tenureYears: 1 | 2 | 3 | 5;
  tdInterestRatePercent: number; // 1-Yr: 6.9%, 2-Yr: 7.0%, 3-Yr: 7.1%, 5-Yr: 7.5%
  monthsActiveBeforeClosure: number; // e.g. 8 months, 24 months, 60 months
  isSection80cClaimed: boolean; // Applicable only for 5-Year tenure
}

export interface PotdResult {
  isEligibleForSection80c: boolean;
  isPrematureClosurePermitted: boolean;
  effectiveInterestRatePercent: number;
  totalInterestEarned: number;
  principalReturned: number;
  totalPayoutAmount: number;
  interestPenaltyAmountDeducted: number;
  section80cReversalWarning: string | null;
  complianceGuidance: string;
}

const POSA_RATE_PERCENT = 4.0; // Post Office Savings Account rate (4.0%)

export function evaluatePotdRules(input: PotdInput): PotdResult {
  const {
    depositAmount,
    tenureYears,
    tdInterestRatePercent,
    monthsActiveBeforeClosure,
    isSection80cClaimed,
  } = input;

  const totalTenureMonths = tenureYears * 12;
  const isMaturity = monthsActiveBeforeClosure >= totalTenureMonths;
  const is5Year = tenureYears === 5;
  const eligible80c = is5Year && isSection80cClaimed;

  // Rule 8(1): No withdrawal permitted before completion of 6 months
  if (monthsActiveBeforeClosure < 6) {
    return {
      isEligibleForSection80c: eligible80c,
      isPrematureClosurePermitted: false,
      effectiveInterestRatePercent: 0,
      totalInterestEarned: 0,
      principalReturned: 0,
      totalPayoutAmount: 0,
      interestPenaltyAmountDeducted: 0,
      section80cReversalWarning: null,
      complianceGuidance:
        'Rule 8(1) Absolute Lock-in: No deposit in a Time Deposit account shall be withdrawn before the expiry of six months from the date of deposit.',
    };
  }

  let effectiveRate = tdInterestRatePercent;
  let penaltyDeducted = 0;
  let section80cReversalWarning: string | null = null;

  if (isMaturity) {
    // Normal maturity: compounded quarterly, paid annually
    effectiveRate = tdInterestRatePercent;
    const years = tenureYears;
    const interest = Math.round(depositAmount * (Math.pow(1 + effectiveRate / 400, 4 * years) - 1));
    return {
      isEligibleForSection80c: eligible80c,
      isPrematureClosurePermitted: true,
      effectiveInterestRatePercent: effectiveRate,
      totalInterestEarned: interest,
      principalReturned: depositAmount,
      totalPayoutAmount: depositAmount + interest,
      interestPenaltyAmountDeducted: 0,
      section80cReversalWarning: null,
      complianceGuidance: `Full Maturity Achieved (${tenureYears} Years): Principal ₹${depositAmount.toLocaleString()} + compound interest ₹${interest.toLocaleString()} at ${effectiveRate}% p.a. paid without any penalty.`,
    };
  }

  // Premature closure
  if (monthsActiveBeforeClosure >= 6 && monthsActiveBeforeClosure < 12) {
    // Rule 8(2): If closed between 6 to 12 months, only POSA rate (4%) payable
    effectiveRate = POSA_RATE_PERCENT;
    const yearsFraction = monthsActiveBeforeClosure / 12;
    const normalInterest = Math.round(
      depositAmount * (Math.pow(1 + tdInterestRatePercent / 400, 4 * yearsFraction) - 1)
    );
    const posaInterest = Math.round(depositAmount * (POSA_RATE_PERCENT / 100) * yearsFraction);
    penaltyDeducted = normalInterest - posaInterest;

    return {
      isEligibleForSection80c: false,
      isPrematureClosurePermitted: true,
      effectiveInterestRatePercent: POSA_RATE_PERCENT,
      totalInterestEarned: posaInterest,
      principalReturned: depositAmount,
      totalPayoutAmount: depositAmount + posaInterest,
      interestPenaltyAmountDeducted: penaltyDeducted,
      section80cReversalWarning: isSection80cClaimed
        ? 'Section 80C Clawback: Premature exit reverses all 80C deductions claimed in earlier FYs under Section 80C(5).'
        : null,
      complianceGuidance: `Rule 8(2) Early Exit (6-12 Months): TD rate forfeit. Payout downgraded to Post Office Savings Account rate (${POSA_RATE_PERCENT}%). Penalty of ₹${penaltyDeducted.toLocaleString()} absorbed.`,
    };
  }

  // Premature closure after 1 year: Rate reduced by 2% below completed years' TD rate
  const completedYears = Math.floor(monthsActiveBeforeClosure / 12);
  effectiveRate = Math.max(POSA_RATE_PERCENT, tdInterestRatePercent - 2.0);
  const yearsFraction = monthsActiveBeforeClosure / 12;
  const normalInterest = Math.round(
    depositAmount * (Math.pow(1 + tdInterestRatePercent / 400, 4 * yearsFraction) - 1)
  );
  const penalInterest = Math.round(
    depositAmount * (Math.pow(1 + effectiveRate / 400, 4 * yearsFraction) - 1)
  );
  penaltyDeducted = Math.max(0, normalInterest - penalInterest);

  if (isSection80cClaimed) {
    section80cReversalWarning =
      'Section 80C Clawback Rule: 5-Year TD closed before 5 years triggers Section 80C(5). The entire principal claimed as tax deduction is deemed income of the withdrawal year.';
  }

  return {
    isEligibleForSection80c: false,
    isPrematureClosurePermitted: true,
    effectiveInterestRatePercent: effectiveRate,
    totalInterestEarned: penalInterest,
    principalReturned: depositAmount,
    totalPayoutAmount: depositAmount + penalInterest,
    interestPenaltyAmountDeducted: penaltyDeducted,
    section80cReversalWarning,
    complianceGuidance: `Rule 8(3) Premature Exit after ${completedYears} years: Interest reduced by 2% penalty (effective ${effectiveRate}%). Total penalty deducted: ₹${penaltyDeducted.toLocaleString()}.`,
  };
}

