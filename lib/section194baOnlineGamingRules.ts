/**
 * Feature 325: Section 194BA Online Gaming Net Winnings TDS & Rule 133 Computation Engine
 *
 * Statutory References:
 * - Section 194BA of the Income-tax Act, 1961 (inserted by Finance Act, 2023).
 * - Section 115BBJ of the Income-tax Act, 1961 (Tax on Net Winnings from Online Games @ 30%).
 * - Rule 133 of the Income-tax Rules, 1962 (Computation of Net Winnings).
 * - CBDT Circular No. 5/2023 dated 22.05.2023.
 *
 * Key Statutory Rules:
 * 1. Scope: Deduction of tax on net winnings in user accounts from online games.
 * 2. No Threshold: Unlike Section 194B (which has a ₹10,000 threshold), Section 194BA has
 *    NO THRESHOLD whatsoever. Every rupee of net winning is subject to 30% TDS.
 * 3. Rate of TDS: Flat 30% under Section 194BA (effective 31.2% including 4% cess).
 * 4. Rule 133 Statutory Formula:
 *    Net Winnings = (A + D) - (B + C)
 *    where:
 *    - A = Aggregate amount withdrawn from the user account during the FY.
 *    - B = Aggregate amount deposited into the user account during the FY.
 *    - C = Opening balance of the user account at the beginning of the FY.
 *    - D = Closing balance of the user account at the time of withdrawal or year-end.
 * 5. Aggregation: Across all user accounts belonging to the same PAN with the intermediary.
 * 6. Non-Refundable Bonus/Incentive: Promotional bonuses that cannot be withdrawn do not form
 *    part of deposit/withdrawal until wagered and converted into withdrawable cash.
 */

export interface Rule133Input {
  totalWithdrawalsInFy: number; // 'A'
  currentWithdrawalRequested: number;
  totalDepositsInFy: number; // 'B'
  openingBalanceAtStartOfFy: number; // 'C'
  remainingAccountBalanceAfterWithdrawal: number; // 'D'
  priorTdsAlreadyDeductedInFy: number;
  hasValidPan: boolean;
}

export interface Section194baResult {
  totalA_Withdrawals: number;
  totalB_Deposits: number;
  openingBalanceC: number;
  closingBalanceD: number;
  grossNetWinnings: number;
  tdsRatePercent: number;
  totalTdsPayableForFy: number;
  tdsDeductibleOnCurrentWithdrawal: number;
  netPayoutToPlayer: number;
  isSubjectToTds: boolean;
  notes: string[];
}

export function calculateRule133NetWinningsTds(input: Rule133Input): Section194baResult {
  const notes: string[] = [];

  const A = Math.max(0, input.totalWithdrawalsInFy + input.currentWithdrawalRequested);
  const B = Math.max(0, input.totalDepositsInFy);
  const C = Math.max(0, input.openingBalanceAtStartOfFy);
  const D = Math.max(0, input.remainingAccountBalanceAfterWithdrawal);

  // Rule 133 formula: Net Winnings = (A + D) - (B + C)
  const totalInflow = A + D;
  const totalOutflow = B + C;
  const grossNetWinnings = Math.max(0, totalInflow - totalOutflow);

  // Rate: 30% under Section 194BA (20% without PAN under 206AA, but 194BA specifies 30%, whichever is higher -> 30%)
  const rate = 30;

  // Total TDS accrued for the FY
  const totalTdsPayableForFy = Math.round((grossNetWinnings * rate) / 100);

  // TDS to deduct on the current withdrawal = totalTdsPayable - priorTdsAlreadyDeducted
  const priorTds = Math.max(0, input.priorTdsAlreadyDeductedInFy);
  const unroundedTdsCurrent = Math.max(0, totalTdsPayableForFy - priorTds);

  // TDS cannot exceed the current withdrawal amount requested
  const tdsDeductibleOnCurrentWithdrawal = Math.min(
    unroundedTdsCurrent,
    input.currentWithdrawalRequested,
  );
  const netPayoutToPlayer = Math.max(
    0,
    input.currentWithdrawalRequested - tdsDeductibleOnCurrentWithdrawal,
  );

  notes.push(
    `Rule 133 Formula: (Withdrawals ₹${A.toLocaleString('en-IN')} + Balance ₹${D.toLocaleString('en-IN')}) - (Deposits ₹${B.toLocaleString('en-IN')} + Opening ₹${C.toLocaleString('en-IN')}) = Net Winnings ₹${grossNetWinnings.toLocaleString('en-IN')}.`,
  );

  if (grossNetWinnings > 0) {
    notes.push(
      'Section 194BA applied: Flat 30% TDS deducted on net winnings (Zero minimum threshold).',
    );
  } else {
    notes.push('Net Winnings <= 0: Player has no net taxable gain; ₹0 TDS deducted.');
  }

  if (!input.hasValidPan) {
    notes.push('Warning: Valid PAN required for tax credit reflection in AIS / Form 26AS.');
  }

  return {
    totalA_Withdrawals: A,
    totalB_Deposits: B,
    openingBalanceC: C,
    closingBalanceD: D,
    grossNetWinnings,
    tdsRatePercent: rate,
    totalTdsPayableForFy,
    tdsDeductibleOnCurrentWithdrawal,
    netPayoutToPlayer,
    isSubjectToTds: tdsDeductibleOnCurrentWithdrawal > 0,
    notes,
  };
}
