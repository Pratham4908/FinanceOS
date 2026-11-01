export interface CashAdvanceInput {
  withdrawalAmountInr: number; // e.g. ₹20,000
  cashAdvanceFeePct?: number; // standard 2.5% to 3.5% (default 2.5%)
  minimumFeeInr?: number; // standard ₹500
  monthlyFinanceChargePct?: number; // e.g. 3.75% per month (45% APR)
  daysUntilRepayment: number; // e.g. 30 days
}

export interface CashAdvanceReport {
  withdrawalAmountInr: number;
  cashAdvanceFeeInr: number;
  gstOnFeeInr: number; // 18% GST on ATM fee
  accumulatedDailyInterestInr: number;
  gstOnInterestInr: number; // 18% GST on finance charges
  totalFinanceChargesAndFeesInr: number;
  effectiveAnnualPercentageRatePct: number;
  totalPayableAmountInr: number;
  personalLoanAlternativeCostInr: number; // alternative interest at 12% p.a.
  wastedExcessCostInr: number;
  warningVerdict: string;
}

/**
 * Calculates the exact predatory cost of Credit Card ATM Cash Withdrawals.
 * In India:
 * 1. Cash advance fee: 2.5% - 3.5% (min ₹500)
 * 2. NO interest-free grace period: Interest begins immediately on day of withdrawal!
 * 3. 18% GST is levied on both the fee and the interest!
 */
export function calculateCreditCardCashAdvance(input: CashAdvanceInput): CashAdvanceReport {
  const amount = Math.max(500, input.withdrawalAmountInr);
  const feePct = (input.cashAdvanceFeePct ?? 2.5) / 100;
  const minFee = input.minimumFeeInr ?? 500;
  const monthlyRatePct = (input.monthlyFinanceChargePct ?? 3.75) / 100; // ~45% APR
  const days = Math.max(1, input.daysUntilRepayment);

  // 1. Upfront Fee
  const rawFee = amount * feePct;
  const cashAdvanceFee = Math.round(Math.max(minFee, rawFee));
  const gstOnFee = Math.round(cashAdvanceFee * 0.18);

  // 2. Immediate Daily Interest (No grace period)
  // Daily interest = (amount * annualRate) / 365
  const annualRate = monthlyRatePct * 12;
  const dailyInterest = (amount * annualRate) / 365;
  const accumulatedInterest = Math.round(dailyInterest * days);
  const gstOnInterest = Math.round(accumulatedInterest * 0.18);

  const totalCharges = cashAdvanceFee + gstOnFee + accumulatedInterest + gstOnInterest;
  const totalPayable = amount + totalCharges;

  // Effective APR factoring upfront fee + 18% GST
  const effectiveApr = Number((((totalCharges / amount) * (365 / days)) * 100).toFixed(1));

  // Bank Personal Loan or Overdraft Alternative (~12% p.a., no upfront cash fee)
  const personalLoanInterest = Math.round(((amount * 0.12) / 365) * days);
  const wastedCost = Math.max(0, totalCharges - personalLoanInterest);

  return {
    withdrawalAmountInr: amount,
    cashAdvanceFeeInr: cashAdvanceFee,
    gstOnFeeInr: gstOnFee,
    accumulatedDailyInterestInr: accumulatedInterest,
    gstOnInterestInr: gstOnInterest,
    totalFinanceChargesAndFeesInr: totalCharges,
    effectiveAnnualPercentageRatePct: effectiveApr,
    totalPayableAmountInr: totalPayable,
    personalLoanAlternativeCostInr: personalLoanInterest,
    wastedExcessCostInr: wastedCost,
    warningVerdict:
      "Credit card ATM cash withdrawals attract zero grace period, 45% APR interest from day one, plus upfront fees and 18% GST.",
  };
}

