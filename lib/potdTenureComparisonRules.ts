/**
 * Feature 311: Post Office Time Deposit (POTD) 1, 2, 3 vs 5-Year Tenures & Quarterly Compounding Matrix
 * 
 * Statutory Post Office Savings Bank Rules (National Savings Time Deposit Scheme, 2019):
 * - Tenures & Current Sovereign Annual Interest Rates:
 *   - 1-Year Account: 6.9% p.a.
 *   - 2-Year Account: 7.0% p.a.
 *   - 3-Year Account: 7.1% p.a.
 *   - 5-Year Account: 7.5% p.a.
 * - Interest Calculation Method:
 *   - Compounded QUARTERLY, payable ANNUALLY.
 *   - Annual compound formula: Principal * (1 + r / 400)^4
 * - Tax Distinction (Section 80C Eligibility):
 *   - ONLY the 5-Year POTD qualifies for tax deduction under Section 80C of the Income-tax Act (up to ₹1,50,000)!
 *   - 1-Year, 2-Year, and 3-Year deposits DO NOT qualify for Section 80C tax deduction!
 *   - Interest is taxable annually under 'Income from Other Sources' (no TDS deducted by India Post).
 * - Premature Withdrawal Rules:
 *   - < 6 months: Strictly NO premature withdrawal allowed.
 *   - 6 to 12 months: Post Office Savings Account interest rate (4.0% p.a.) paid instead of contracted rate.
 *   - After 1 year (for 2, 3, or 5-year deposit): 2% deduction from the interest rate corresponding to completed whole years.
 */

export type PotdTenureType = 1 | 2 | 3 | 5;

export interface PotdComparisonInput {
  depositAmount: number;
  tenureYears: PotdTenureType;
  monthsElapsedBeforeExit?: number;
}

export interface PotdComparisonResult {
  depositAmount: number;
  tenureYears: PotdTenureType;
  annualInterestRatePercent: number;
  isEligibleForSection80C: boolean;
  totalMaturityPayout: number;
  totalInterestEarned: number;
  effectiveAnnualYieldPercent: number;
  prematureWithdrawalStatus: {
    canWithdraw: boolean;
    effectivePenaltyRate: number;
    payoutAmount: number;
    ruleDescription: string;
  };
  statutoryAdvisory: string[];
}

export const POTD_RATES: Record<PotdTenureType, number> = {
  1: 6.9,
  2: 7.0,
  3: 7.1,
  5: 7.5,
};

export const POST_OFFICE_SAVINGS_RATE = 4.0; // 4% p.a.

export function calculatePotdComparison(input: PotdComparisonInput): PotdComparisonResult {
  const { depositAmount, tenureYears, monthsElapsedBeforeExit = 0 } = input;
  const principal = Math.max(1000, depositAmount);
  const rate = POTD_RATES[tenureYears] || 7.5;

  // Quarterly compounding formula per year: (1 + rate / 400)^4
  // For 't' years: principal * (1 + rate / 400)^(4 * t)
  const totalMaturityPayout = Math.round(
    principal * Math.pow(1 + rate / 400, 4 * tenureYears)
  );
  const totalInterestEarned = totalMaturityPayout - principal;
  const effectiveAnnualYield =
    Math.round(((Math.pow(1 + rate / 400, 4) - 1) * 100) * 100) / 100;

  const is80C = tenureYears === 5;

  // Premature withdrawal calculation
  let canWithdraw = false;
  let effectivePenaltyRate = 0;
  let prematurePayout = principal;
  let ruleDescription = "";

  if (monthsElapsedBeforeExit < 6) {
    canWithdraw = false;
    effectivePenaltyRate = 0;
    prematurePayout = 0;
    ruleDescription = "Premature withdrawal strictly prohibited before 6 months.";
  } else if (monthsElapsedBeforeExit >= 6 && monthsElapsedBeforeExit < 12) {
    canWithdraw = true;
    effectivePenaltyRate = POST_OFFICE_SAVINGS_RATE;
    const yearsFraction = monthsElapsedBeforeExit / 12;
    const interest = Math.round(principal * (POST_OFFICE_SAVINGS_RATE / 100) * yearsFraction);
    prematurePayout = principal + interest;
    ruleDescription = "Between 6 and 12 months: Paid at Post Office Savings Account rate (4.0% simple interest).";
  } else if (monthsElapsedBeforeExit >= 12 && monthsElapsedBeforeExit < tenureYears * 12) {
    canWithdraw = true;
    const completedYears = Math.floor(monthsElapsedBeforeExit / 12);
    const applicableRate = (POTD_RATES[completedYears as PotdTenureType] || 6.9) - 2.0; // 2% penalty
    effectivePenaltyRate = applicableRate;
    prematurePayout = Math.round(
      principal * Math.pow(1 + applicableRate / 400, 4 * completedYears)
    );
    ruleDescription = `Premature exit after ${completedYears} complete year(s): 2% deducted from ${completedYears}-year rate (${applicableRate}% applied).`;
  } else {
    canWithdraw = true;
    effectivePenaltyRate = rate;
    prematurePayout = totalMaturityPayout;
    ruleDescription = "Full maturity reached. 100% contracted interest and principal paid.";
  }

  const statutoryAdvisory: string[] = [];
  if (is80C) {
    statutoryAdvisory.push(
      "Section 80C Benefit: 5-Year POTD deposit qualifies for deduction up to ₹1,50,000 under Section 80C."
    );
  } else {
    statutoryAdvisory.push(
      `No Section 80C Benefit: ${tenureYears}-Year POTD does NOT qualify for Section 80C (only 5-Year deposit qualifies).`
    );
  }
  statutoryAdvisory.push(
    `Interest compounded quarterly at ${rate}% p.a. (Effective annual yield: ${effectiveAnnualYield}%).`
  );
  statutoryAdvisory.push(
    "Interest paid annually to savings account; fully taxable under 'Income from Other Sources' (no TDS by Post Office)."
  );

  return {
    depositAmount: principal,
    tenureYears,
    annualInterestRatePercent: rate,
    isEligibleForSection80C: is80C,
    totalMaturityPayout,
    totalInterestEarned,
    effectiveAnnualYieldPercent: effectiveAnnualYield,
    prematureWithdrawalStatus: {
      canWithdraw,
      effectivePenaltyRate,
      payoutAmount: prematurePayout,
      ruleDescription,
    },
    statutoryAdvisory,
  };
}

