export interface BalanceTransferInput {
  transferredBalanceInr: number; // e.g. ₹1,00,000
  tenorMonths: number; // e.g. 6, 9, 12 months
  monthlyInterestRatePct?: number; // e.g. 1.10% per month
  upfrontProcessingFeePct?: number; // e.g. 2.0%
  gstRatePct?: number; // 18% GST
  plannedMonthlyFreshSpendInr?: number; // Retail spend on card
}

export interface BalanceTransferReport {
  transferredBalanceInr: number;
  tenorMonths: number;
  upfrontFeeWithGstInr: number;
  monthlyEmiInr: number;
  totalInterestPaidInr: number;
  totalCostOfTransferInr: number; // Interest + Processing fee + GST
  effectiveAnnualPercentageRateAprPct: number; // True effective APR
  gracePeriodForfeitureRisk: boolean; // Fresh spends attract interest from day 1!
  verdict: 'ATTRACTIVE' | 'MODERATE' | 'EXPENSIVE_TRAP';
  criticalAdvisory: string;
}

export const DEFAULT_GST_PCT = 18;
export const DEFAULT_PROCESSING_FEE_PCT = 2.0;

/**
 * Calculates true Effective Annual Percentage Rate (APR), processing fees,
 * and grace period revocation risks for Credit Card Balance Transfers & EMI conversions.
 */
export function calculateBalanceTransferApr(input: BalanceTransferInput): BalanceTransferReport {
  const balance = Math.max(5000, input.transferredBalanceInr);
  const n = Math.max(1, input.tenorMonths);
  const monthlyRatePct = input.monthlyInterestRatePct ?? 1.10;
  const r = monthlyRatePct / 100;
  const feePct = input.upfrontProcessingFeePct ?? DEFAULT_PROCESSING_FEE_PCT;
  const gstRate = (input.gstRatePct ?? DEFAULT_GST_PCT) / 100;

  // Upfront processing fee + GST
  const baseProcessingFee = balance * (feePct / 100);
  const feeWithGst = Math.round(baseProcessingFee * (1 + gstRate));

  // Reducing balance EMI: E = P * r * (1+r)^n / ((1+r)^n - 1)
  let emi = 0;
  if (r > 0) {
    emi = Math.round((balance * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
  } else {
    emi = Math.round(balance / n);
  }

  const totalRepayment = emi * n;
  const totalInterest = Math.max(0, totalRepayment - balance);
  const totalCost = totalInterest + feeWithGst;

  // Effective APR approximation accounting for upfront fee deduction from net proceeds
  // Net disbursed = balance - feeWithGst
  const netDisbursed = balance - feeWithGst;
  const nominalAnnualRate = monthlyRatePct * 12;
  const feeImpactApr = (feeWithGst / netDisbursed) * (12 / n) * 100;
  const effectiveApr = Number((nominalAnnualRate + feeImpactApr).toFixed(2));

  let verdict: BalanceTransferReport['verdict'] = 'MODERATE';
  if (effectiveApr <= 14) {
    verdict = 'ATTRACTIVE';
  } else if (effectiveApr >= 22) {
    verdict = 'EXPENSIVE_TRAP';
  }

  const freshSpendActive = (input.plannedMonthlyFreshSpendInr ?? 0) > 0;

  return {
    transferredBalanceInr: balance,
    tenorMonths: n,
    upfrontFeeWithGstInr: feeWithGst,
    monthlyEmiInr: emi,
    totalInterestPaidInr: totalInterest,
    totalCostOfTransferInr: totalCost,
    effectiveAnnualPercentageRateAprPct: effectiveApr,
    gracePeriodForfeitureRisk: true, // Inherent to virtually all Indian credit card balance transfers
    verdict,
    criticalAdvisory: freshSpendActive
      ? `CRITICAL WARNING: Balance transfer revokes interest-free grace period on fresh retail purchases! Fresh ₹${(input.plannedMonthlyFreshSpendInr ?? 0).toLocaleString('en-IN')}/mo spends will accrue ~42% finance charges immediately from transaction date.`
      : `True effective APR is ${effectiveApr}%. Do NOT use this card for fresh retail spending until balance transfer EMI is 100% extinguished.`,
  };
}

