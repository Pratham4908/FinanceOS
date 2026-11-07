/**
 * Feature 221: Section 194BA Online Gaming Net Winnings 30% TDS Sentinel
 * Reference: Section 194BA & Section 115BBJ of Income Tax Act 1961, Rule 133 of Income Tax Rules.
 */

export interface OnlineGamingWithdrawalInput {
  walletWithdrawalAmount: number;
  totalDepositsInUserAccount: number;
  openingWalletBalanceAtStartOfFy: number;
  totalPriorWithdrawalsInFy: number;
  closingWalletBalanceAtRequest: number;
  userHasValidPan: boolean;
  isEndOfFinancialYearMarch31Settlement: boolean;
}

export interface OnlineGamingWithdrawalResult {
  isTdsApplicable: boolean;
  netWinningsCalculated: number; // Formula under Rule 133
  tdsRatePercent: number; // 30% flat (or 20% penal under 206AA if no PAN, though 194BA itself is 30%)
  tdsAmountWithheld: number;
  netWalletPayoutToUser: number;
  statutoryThreshold: number; // ₹0 (Zero threshold - applies from ₹1 winning!)
  cessRatePercent: number; // 4%
  effectiveTotalTaxRatePercent: number; // 31.2% in annual ITR under Sec 115BBJ
  regulatoryNotice: string;
}

export function calculateSection194baOnlineGamingTds(
  input: OnlineGamingWithdrawalInput
): OnlineGamingWithdrawalResult {
  const {
    walletWithdrawalAmount,
    totalDepositsInUserAccount,
    openingWalletBalanceAtStartOfFy,
    totalPriorWithdrawalsInFy,
    closingWalletBalanceAtRequest,
    userHasValidPan,
    isEndOfFinancialYearMarch31Settlement,
  } = input;

  // Rule 133 Net Winnings Formula:
  // For withdrawal during the year:
  // Net Winnings = (Total Withdrawals including current withdrawal) - (Total Deposits) - (Opening Balance)
  // If positive, TDS @ 30% is deducted from the withdrawal amount!
  const totalCumulativeWithdrawals = totalPriorWithdrawalsInFy + walletWithdrawalAmount;
  const netWinnings = Math.max(
    0,
    totalCumulativeWithdrawals - totalDepositsInUserAccount - openingWalletBalanceAtStartOfFy
  );

  const taxableComponent = Math.min(walletWithdrawalAmount, netWinnings);
  const isApplicable = taxableComponent > 0;

  // Rate: 30% flat under Section 194BA
  const effectiveRate = !isApplicable ? 0 : userHasValidPan ? 30 : 30; // 30% is already higher than 20% under 206AA
  const tdsAmount = isApplicable ? Math.round((taxableComponent * effectiveRate) / 100) : 0;

  return {
    isTdsApplicable: isApplicable,
    netWinningsCalculated: netWinnings,
    tdsRatePercent: effectiveRate,
    tdsAmountWithheld: tdsAmount,
    netWalletPayoutToUser: walletWithdrawalAmount - tdsAmount,
    statutoryThreshold: 0, // Zero threshold
    cessRatePercent: 4,
    effectiveTotalTaxRatePercent: 31.2,
    regulatoryNotice: isApplicable
      ? `30% TDS deducted at source under Section 194BA on net online gaming winnings of ₹${taxableComponent.toLocaleString()} (Rule 133 formula). Under Section 115BBJ, online gaming is taxed at flat 30% + 4% cess with ZERO basic exemption or expense deductions.`
      : "Withdrawal represents non-taxable recovery of deposited capital. Zero net winnings accrued under Rule 133; zero TDS withheld.",
  };
}

