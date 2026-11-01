export interface RdInput {
  monthlyInstallmentInr: number; // e.g. ₹10,000
  annualInterestRatePct: number; // e.g. 7.1%
  tenureMonths: number; // e.g. 12, 24, 36, 60
  isSeniorCitizen?: boolean; // additional 0.50% interest & higher TDS threshold
}

export interface RdMaturityReport {
  monthlyInstallmentInr: number;
  tenureMonths: number;
  totalDepositInr: number;
  maturityAmountInr: number;
  totalInterestEarnedInr: number;
  effectiveAnnualYieldPct: number;
  isTdsApplicable: boolean;
  tdsDeductionThresholdInr: number; // ₹40,000 for regular, ₹50,000 for seniors
  estimatedTdsInr: number; // 10% under Section 194A if interest > threshold
  netMaturityPostTdsInr: number;
}

/**
 * Calculates Recurring Deposit (RD) with Quarterly Compounding as per Indian Banking Standards.
 * Formula: Each monthly installment earns interest compounded quarterly for its tenure.
 * N = tenure in quarters.
 * Formula for each deposit i (month 0 to tenureMonths - 1):
 * months remaining = tenureMonths - i
 * quarters remaining = (tenureMonths - i) / 3
 * amount = P * (1 + r/4)^(quarters remaining)
 */
export function calculateRdMaturity(input: RdInput): RdMaturityReport {
  const p = Math.max(100, input.monthlyInstallmentInr);
  const ratePct = Math.max(0.1, input.annualInterestRatePct);
  const months = Math.max(1, Math.round(input.tenureMonths));
  const isSenior = input.isSeniorCitizen === true;

  const totalDeposit = p * months;
  const quarterlyRate = ratePct / 100 / 4;

  let maturity = 0;
  for (let m = 0; m < months; m++) {
    const monthsRemaining = months - m;
    const quartersRemaining = monthsRemaining / 3;
    const depositMaturity = p * Math.pow(1 + quarterlyRate, quartersRemaining);
    maturity += depositMaturity;
  }

  const maturityRounded = Math.round(maturity);
  const interestEarned = Math.max(0, maturityRounded - totalDeposit);

  // Effective yield = (interest / totalDeposit) / (months / 12) * 100
  const tenureYears = months / 12;
  const effectiveYield = Number(((interestEarned / totalDeposit / tenureYears) * 100).toFixed(2));

  // Section 194A TDS rules
  const tdsThreshold = isSenior ? 50000 : 40000;
  const isTdsApplicable = interestEarned > tdsThreshold;
  const estimatedTds = isTdsApplicable ? Math.round(interestEarned * 0.1) : 0;
  const netMaturity = maturityRounded - estimatedTds;

  return {
    monthlyInstallmentInr: p,
    tenureMonths: months,
    totalDepositInr: totalDeposit,
    maturityAmountInr: maturityRounded,
    totalInterestEarnedInr: interestEarned,
    effectiveAnnualYieldPct: effectiveYield,
    isTdsApplicable,
    tdsDeductionThresholdInr: tdsThreshold,
    estimatedTdsInr: estimatedTds,
    netMaturityPostTdsInr: netMaturity,
  };
}

