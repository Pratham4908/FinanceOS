import { calculateSection194baOnlineGamingTds } from "../lib/section194baOnlineGamingTds";

describe("Section 194BA Online Gaming Net Winnings 30% TDS (Feature 221)", () => {
  it("should not deduct TDS if user is merely withdrawing their own deposit capital", () => {
    // Deposited 50,000, withdrawing 20,000 -> Net winnings = 20,000 - 50,000 = 0
    const res = calculateSection194baOnlineGamingTds({
      walletWithdrawalAmount: 20000,
      totalDepositsInUserAccount: 50000,
      openingWalletBalanceAtStartOfFy: 0,
      totalPriorWithdrawalsInFy: 0,
      closingWalletBalanceAtRequest: 30000,
      userHasValidPan: true,
      isEndOfFinancialYearMarch31Settlement: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.netWinningsCalculated).toBe(0);
    expect(res.tdsAmountWithheld).toBe(0);
    expect(res.netWalletPayoutToUser).toBe(20000);
  });

  it("should deduct 30% TDS strictly on net winnings once withdrawals exceed deposits", () => {
    // Deposited: 20,000. Prior withdrawals: 15,000. Current withdrawal: 25,000.
    // Total withdrawals = 40,000. Net winnings = 40,000 - 20,000 = 20,000.
    // Taxable portion of this withdrawal = 20,000. 30% of 20,000 = 6,000 TDS.
    const res = calculateSection194baOnlineGamingTds({
      walletWithdrawalAmount: 25000,
      totalDepositsInUserAccount: 20000,
      openingWalletBalanceAtStartOfFy: 0,
      totalPriorWithdrawalsInFy: 15000,
      closingWalletBalanceAtRequest: 5000,
      userHasValidPan: true,
      isEndOfFinancialYearMarch31Settlement: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.netWinningsCalculated).toBe(20000);
    expect(res.tdsRatePercent).toBe(30);
    expect(res.tdsAmountWithheld).toBe(6000);
    expect(res.netWalletPayoutToUser).toBe(19000); // 25,000 - 6,000
    expect(res.statutoryThreshold).toBe(0);
  });
});

