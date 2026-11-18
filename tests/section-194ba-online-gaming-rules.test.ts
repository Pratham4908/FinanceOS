import { calculateRule133NetWinningsTds } from '../lib/section194baOnlineGamingRules';

describe('Feature 325: Section 194BA Online Gaming Net Winnings TDS & Rule 133 Engine', () => {
  it('calculates 30% TDS on net winnings per Rule 133 statutory formula', () => {
    // Deposits: ₹10,000, Opening: ₹0
    // Requesting withdrawal: ₹15,000, Remaining balance: ₹0
    // A = 15,000, D = 0 -> Inflow = 15,000
    // B = 10,000, C = 0 -> Outflow = 10,000
    // Net winnings = 5,000
    // TDS @ 30% = 1,500
    // Net payout = 15,000 - 1,500 = 13,500
    const res = calculateRule133NetWinningsTds({
      totalWithdrawalsInFy: 0,
      currentWithdrawalRequested: 15000,
      totalDepositsInFy: 10000,
      openingBalanceAtStartOfFy: 0,
      remainingAccountBalanceAfterWithdrawal: 0,
      priorTdsAlreadyDeductedInFy: 0,
      hasValidPan: true,
    });

    expect(res.grossNetWinnings).toBe(5000);
    expect(res.tdsRatePercent).toBe(30);
    expect(res.tdsDeductibleOnCurrentWithdrawal).toBe(1500);
    expect(res.netPayoutToPlayer).toBe(13500);
    expect(res.isSubjectToTds).toBe(true);
  });

  it('deducts ₹0 TDS when net winnings are zero or negative (deposits exceed inflows)', () => {
    // Deposits: ₹20,000, Requesting withdrawal: ₹5,000, Remaining balance: ₹2,000
    // A = 5,000, D = 2,000 -> 7,000
    // B = 20,000, C = 0 -> 20,000
    // Net winnings = 0 (loss)
    const res = calculateRule133NetWinningsTds({
      totalWithdrawalsInFy: 0,
      currentWithdrawalRequested: 5000,
      totalDepositsInFy: 20000,
      openingBalanceAtStartOfFy: 0,
      remainingAccountBalanceAfterWithdrawal: 2000,
      priorTdsAlreadyDeductedInFy: 0,
      hasValidPan: true,
    });

    expect(res.grossNetWinnings).toBe(0);
    expect(res.tdsDeductibleOnCurrentWithdrawal).toBe(0);
    expect(res.netPayoutToPlayer).toBe(5000);
    expect(res.isSubjectToTds).toBe(false);
  });

  it('credits prior TDS already deducted in the same FY', () => {
    // Total deposits: ₹50,000
    // Prior withdrawals: ₹30,000, Current withdrawal: ₹40,000, Remaining balance: ₹0
    // A = 70,000, D = 0 -> Inflow = 70,000
    // Outflow = 50,000
    // Cumulative Net Winnings = 20,000 -> Total TDS payable = 6,000
    // Prior TDS already deducted = 3,000
    // Current TDS = 6,000 - 3,000 = 3,000
    const res = calculateRule133NetWinningsTds({
      totalWithdrawalsInFy: 30000,
      currentWithdrawalRequested: 40000,
      totalDepositsInFy: 50000,
      openingBalanceAtStartOfFy: 0,
      remainingAccountBalanceAfterWithdrawal: 0,
      priorTdsAlreadyDeductedInFy: 3000,
      hasValidPan: true,
    });

    expect(res.grossNetWinnings).toBe(20000);
    expect(res.totalTdsPayableForFy).toBe(6000);
    expect(res.tdsDeductibleOnCurrentWithdrawal).toBe(3000);
    expect(res.netPayoutToPlayer).toBe(37000);
  });

  it('enforces 30% TDS even on small net winnings of ₹500 (No minimum threshold under 194BA)', () => {
    // Deposits: ₹1,000, Withdrawal: ₹1,500, Balance: 0
    // Net winnings: ₹500
    // TDS @ 30% = ₹150
    const res = calculateRule133NetWinningsTds({
      totalWithdrawalsInFy: 0,
      currentWithdrawalRequested: 1500,
      totalDepositsInFy: 1000,
      openingBalanceAtStartOfFy: 0,
      remainingAccountBalanceAfterWithdrawal: 0,
      priorTdsAlreadyDeductedInFy: 0,
      hasValidPan: true,
    });

    expect(res.grossNetWinnings).toBe(500);
    expect(res.tdsDeductibleOnCurrentWithdrawal).toBe(150);
    expect(res.netPayoutToPlayer).toBe(1350);
  });
});
