/**
 * Feature 288: Post Office Monthly Income Scheme (POMIS) Joint Account ₹15L Ceiling & 5-Year Maturity Sentinel
 * 
 * Statutory Post Office Savings Bank Rules:
 * - Current Interest Rate: 7.4% per annum, payable monthly.
 * - Minimum deposit: ₹1,000 (multiples of ₹1,000).
 * - Maximum deposit ceilings (revised under Budget 2023):
 *   - Single Account: ₹9,00,000
 *   - Joint Account (up to 3 adults): ₹15,00,000
 * - In a Joint Account, all joint holders have an equal share in investment.
 * - Maturity tenure: 5 years (60 months) from deposit date.
 * - Premature closure rules (National Savings Monthly Income Account Scheme, 2019):
 *   - Under 1 year: No withdrawal / premature closure permitted.
 *   - Between 1 year and 3 years: 2% deduction from original principal.
 *   - Between 3 years and 5 years: 1% deduction from original principal.
 * - Tax Treatment:
 *   - Interest is 100% taxable under 'Income from Other Sources' in the taxpayer's slab.
 *   - No TDS deducted by Department of Posts / India Post.
 *   - Does NOT qualify for Section 80C deduction.
 */

export type PomisAccountType = "SINGLE" | "JOINT";

export interface PomisCalculationInput {
  depositAmount: number;
  accountType: PomisAccountType;
  numberOfJointHolders?: number; // 2 or 3 for JOINT
  holdingMonthsElapsed?: number; // 0 to 60
}

export interface PomisCalculationResult {
  isDepositValid: boolean;
  maximumAllowedDeposit: number;
  excessDeposit: number;
  approvedDeposit: number;
  monthlyInterestPayout: number;
  annualInterestPayout: number;
  totalFiveYearInterest: number;
  perHolderShareDeposit: number;
  perHolderMonthlyPayout: number;
  prematureExitStatus: {
    canWithdraw: boolean;
    penaltyPercent: number;
    penaltyAmount: number;
    netPrincipalReturned: number;
    ruleExplanation: string;
  };
  taxNotice: string;
  complianceNotes: string[];
}

export const POMIS_CURRENT_ANNUAL_INTEREST_RATE = 7.4; // 7.4%
export const POMIS_SINGLE_CAP = 900000; // ₹9 Lakhs
export const POMIS_JOINT_CAP = 1500000; // ₹15 Lakhs
export const POMIS_MINIMUM_DEPOSIT = 1000;
export const POMIS_TENURE_MONTHS = 60; // 5 years

export function calculatePomisMonthlyIncome(input: PomisCalculationInput): PomisCalculationResult {
  const { depositAmount, accountType, numberOfJointHolders = 2, holdingMonthsElapsed = 0 } = input;

  const maxCap = accountType === "SINGLE" ? POMIS_SINGLE_CAP : POMIS_JOINT_CAP;
  const isDepositValid = depositAmount >= POMIS_MINIMUM_DEPOSIT && depositAmount <= maxCap;
  const excessDeposit = Math.max(0, depositAmount - maxCap);
  const approvedDeposit = Math.min(depositAmount, maxCap);

  // Monthly payout formula: (Principal * Rate / 100) / 12
  const annualInterest = (approvedDeposit * POMIS_CURRENT_ANNUAL_INTEREST_RATE) / 100;
  const monthlyInterest = Math.round(annualInterest / 12);
  const total5YrInterest = monthlyInterest * POMIS_TENURE_MONTHS;

  const holderCount = accountType === "SINGLE" ? 1 : Math.max(2, Math.min(3, numberOfJointHolders));
  const perHolderShareDeposit = Math.round(approvedDeposit / holderCount);
  const perHolderMonthlyPayout = Math.round(monthlyInterest / holderCount);

  // Premature withdrawal logic
  let canWithdraw = false;
  let penaltyPercent = 0;
  let penaltyAmount = 0;
  let netPrincipalReturned = approvedDeposit;
  let ruleExplanation = "";

  if (holdingMonthsElapsed < 12) {
    canWithdraw = false;
    penaltyPercent = 0;
    penaltyAmount = 0;
    netPrincipalReturned = 0;
    ruleExplanation = "Premature closure strictly prohibited before completion of 1 year (12 months).";
  } else if (holdingMonthsElapsed >= 12 && holdingMonthsElapsed < 36) {
    canWithdraw = true;
    penaltyPercent = 2.0; // 2% penalty
    penaltyAmount = Math.round((approvedDeposit * penaltyPercent) / 100);
    netPrincipalReturned = approvedDeposit - penaltyAmount;
    ruleExplanation = "Premature exit between 1 and 3 years attracts 2% principal deduction penalty.";
  } else if (holdingMonthsElapsed >= 36 && holdingMonthsElapsed < 60) {
    canWithdraw = true;
    penaltyPercent = 1.0; // 1% penalty
    penaltyAmount = Math.round((approvedDeposit * penaltyPercent) / 100);
    netPrincipalReturned = approvedDeposit - penaltyAmount;
    ruleExplanation = "Premature exit between 3 and 5 years attracts 1% principal deduction penalty.";
  } else {
    // 60 months or more: Full maturity
    canWithdraw = true;
    penaltyPercent = 0;
    penaltyAmount = 0;
    netPrincipalReturned = approvedDeposit;
    ruleExplanation = "Maturity completed (5 years). 100% principal returned with zero deduction.";
  }

  const complianceNotes: string[] = [];
  if (excessDeposit > 0) {
    complianceNotes.push(
      `Deposit of ₹${depositAmount.toLocaleString("en-IN")} exceeds the statutory ₹${maxCap.toLocaleString("en-IN")} ceiling for a ${accountType.toLowerCase()} account. The excess ₹${excessDeposit.toLocaleString("en-IN")} will earn only standard Post Office savings interest (4.0%) and must be refunded.`
    );
  }
  complianceNotes.push(
    `Interest rate fixed at ${POMIS_CURRENT_ANNUAL_INTEREST_RATE}% p.a. for entire 5-year duration.`
  );
  complianceNotes.push("Monthly interest can be automatically credited to Post Office Savings Bank or mapped commercial bank ECS account.");

  return {
    isDepositValid,
    maximumAllowedDeposit: maxCap,
    excessDeposit,
    approvedDeposit,
    monthlyInterestPayout: monthlyInterest,
    annualInterestPayout: Math.round(annualInterest),
    totalFiveYearInterest: total5YrInterest,
    perHolderShareDeposit,
    perHolderMonthlyPayout,
    prematureExitStatus: {
      canWithdraw,
      penaltyPercent,
      penaltyAmount,
      netPrincipalReturned,
      ruleExplanation,
    },
    taxNotice:
      "POMIS interest is taxable under 'Income from Other Sources'. Post Office deducts NO TDS. Taxpayer must declare in ITR.",
    complianceNotes,
  };
}

