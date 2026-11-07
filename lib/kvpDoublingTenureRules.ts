/**
 * Feature 291: Kisan Vikas Patra (KVP) Doubling Tenure (115 Months) & Premature Exit Rule 7
 * 
 * Statutory Government of India Ministry of Finance Rules (Kisan Vikas Patra Scheme, 2019):
 * - Interest rate: 7.5% per annum compounded annually.
 * - Doubling Tenure: 115 months (9 years, 7 months), at which invested amount exactly doubles (2x).
 * - Minimum deposit: ₹1,000 (multiples of ₹100, no upper ceiling).
 * - Premature Closure under Rule 7:
 *   - Minimum statutory lock-in period: 2 years and 6 months (30 months / 2.5 years).
 *   - Before 30 months: NO premature closure permitted except:
 *     (a) on death of the account holder or any of the holders in joint account;
 *     (b) on forfeiture by a pledgee being a Gazetted Officer;
 *     (c) when ordered by a court of law.
 *   - After 30 months: Allowed at designated table redemption values per ₹1,000 face value:
 *     - 30 to < 36 months (2.5 - 3 yrs): ₹1,173 per ₹1,000
 *     - 36 to < 42 months (3.0 - 3.5 yrs): ₹1,211 per ₹1,000
 *     - 42 to < 48 months (3.5 - 4 yrs): ₹1,251 per ₹1,000
 *     - 48 to < 54 months (4.0 - 4.5 yrs): ₹1,291 per ₹1,000
 *     - 54 to < 60 months (4.5 - 5 yrs): ₹1,333 per ₹1,000
 *     - 60 to < 66 months (5.0 - 5.5 yrs): ₹1,377 per ₹1,000
 *     - 66 to < 72 months (5.5 - 6 yrs): ₹1,422 per ₹1,000
 *     - 72 to < 78 months (6.0 - 6.5 yrs): ₹1,468 per ₹1,000
 *     - 78 to < 84 months (6.5 - 7 yrs): ₹1,516 per ₹1,000
 *     - 84 to < 90 months (7.0 - 7.5 yrs): ₹1,566 per ₹1,000
 *     - 90 to < 96 months (7.5 - 8 yrs): ₹1,617 per ₹1,000
 *     - 96 to < 102 months (8.0 - 8.5 yrs): ₹1,670 per ₹1,000
 *     - 102 to < 108 months (8.5 - 9 yrs): ₹1,725 per ₹1,000
 *     - 108 to < 114 months (9.0 - 9.5 yrs): ₹1,781 per ₹1,000
 *     - At 115 months (Maturity): ₹2,000 per ₹1,000 (Exact 2x Double)
 * - Tax Treatment:
 *   - Accrual basis interest taxable annually under 'Income from Other Sources'.
 *   - No 80C deduction; No TDS deducted at source by India Post.
 */

export interface KvpInput {
  depositAmount: number;
  holdingMonthsElapsed: number; // 0 to 115
}

export interface KvpResult {
  depositAmount: number;
  maturityMonths: number;
  maturityAmount: number;
  doublingFactor: number;
  interestRateAnnualPercent: number;
  currentRedemptionValue: number;
  accruedInterestSoFar: number;
  canPrematurelyExit: boolean;
  prematureExitRule: string;
  isFullyMatured: boolean;
  taxGuidance: string;
}

export const KVP_MATURITY_MONTHS = 115;
export const KVP_ANNUAL_INTEREST_RATE = 7.5;
export const KVP_MIN_LOCKIN_MONTHS = 30; // 2.5 years

const KVP_TABLE_VALUE_PER_1000: { minMonth: number; maxMonth: number; payoutPer1000: number }[] = [
  { minMonth: 30, maxMonth: 35, payoutPer1000: 1173 },
  { minMonth: 36, maxMonth: 41, payoutPer1000: 1211 },
  { minMonth: 42, maxMonth: 47, payoutPer1000: 1251 },
  { minMonth: 48, maxMonth: 53, payoutPer1000: 1291 },
  { minMonth: 54, maxMonth: 59, payoutPer1000: 1333 },
  { minMonth: 60, maxMonth: 65, payoutPer1000: 1377 },
  { minMonth: 66, maxMonth: 71, payoutPer1000: 1422 },
  { minMonth: 72, maxMonth: 77, payoutPer1000: 1468 },
  { minMonth: 78, maxMonth: 83, payoutPer1000: 1516 },
  { minMonth: 84, maxMonth: 89, payoutPer1000: 1566 },
  { minMonth: 90, maxMonth: 95, payoutPer1000: 1617 },
  { minMonth: 96, maxMonth: 101, payoutPer1000: 1670 },
  { minMonth: 102, maxMonth: 107, payoutPer1000: 1725 },
  { minMonth: 108, maxMonth: 114, payoutPer1000: 1781 },
];

export function calculateKvpMaturityAndExit(input: KvpInput): KvpResult {
  const deposit = Math.max(1000, input.depositAmount);
  const months = Math.max(0, input.holdingMonthsElapsed);

  const maturityAmount = deposit * 2; // Doubled
  const isFullyMatured = months >= KVP_MATURITY_MONTHS;

  let canPrematurelyExit = false;
  let currentRedemptionValue = deposit;
  let prematureExitRule = "";

  if (isFullyMatured) {
    canPrematurelyExit = true;
    currentRedemptionValue = maturityAmount;
    prematureExitRule = `Maturity attained at ${KVP_MATURITY_MONTHS} months (9 years 7 months). Full 2x doubled corpus disbursed.`;
  } else if (months < KVP_MIN_LOCKIN_MONTHS) {
    canPrematurelyExit = false;
    currentRedemptionValue = deposit;
    prematureExitRule = `Rule 7 Statutory Lock-in: Premature encashment strictly prohibited before 30 months (2.5 years) except upon death or court decree.`;
  } else {
    canPrematurelyExit = true;
    // Find matching bracket in table
    const bracket = KVP_TABLE_VALUE_PER_1000.find(
      (b) => months >= b.minMonth && months <= b.maxMonth
    );
    const ratePer1000 = bracket ? bracket.payoutPer1000 : 1781;
    currentRedemptionValue = Math.round((deposit / 1000) * ratePer1000);
    prematureExitRule = `Rule 7 Permitted Exit: Encashed at month ${months}. Table payout of ₹${ratePer1000} per ₹1,000 principal.`;
  }

  const accruedInterestSoFar = Math.max(0, currentRedemptionValue - deposit);

  return {
    depositAmount: deposit,
    maturityMonths: KVP_MATURITY_MONTHS,
    maturityAmount,
    doublingFactor: 2.0,
    interestRateAnnualPercent: KVP_ANNUAL_INTEREST_RATE,
    currentRedemptionValue,
    accruedInterestSoFar,
    canPrematurelyExit,
    prematureExitRule,
    isFullyMatured,
    taxGuidance:
      "Interest accumulates annually and is taxable under 'Income from Other Sources' on accrual basis. No Section 80C deduction. No TDS at Post Office.",
  };
}

