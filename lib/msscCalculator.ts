export interface MsscInput {
  depositAmountInr: number; // Max ₹2,00,000
  annualInterestRatePct?: number; // 7.5% per annum
  taxSlabRatePct?: number; // Investor slab rate (e.g. 0%, 5%, 20%, 30%)
}

export interface MsscReport {
  principalInr: number;
  tenureYears: number;
  interestRatePct: number;
  maturityAmountInr: number;
  totalInterestEarnedInr: number;
  partialWithdrawalAllowedInr: number; // 40% after 1 year
  netPostTaxGainInr: number;
  tdsApplicable: boolean;
  notes: string;
}

export const MSSC_MAX_DEPOSIT_INR = 200000;
export const MSSC_MIN_DEPOSIT_INR = 1000;
export const MSSC_TENURE_YEARS = 2;

/**
 * Calculates maturity, interest compounding quarterly, and taxability for
 * Mahila Samman Savings Certificate (MSSC) under Ministry of Finance rules.
 */
export function calculateMsscInvestment(input: MsscInput): MsscReport {
  const principal = Math.min(
    MSSC_MAX_DEPOSIT_INR,
    Math.max(MSSC_MIN_DEPOSIT_INR, input.depositAmountInr || 200000)
  );
  const ratePct = input.annualInterestRatePct ?? 7.5;
  const rate = ratePct / 100;
  const slabRate = ((input.taxSlabRatePct ?? 20) / 100) * 1.04;

  // Quarterly compounding for 2 years (n = 4 * 2 = 8 periods)
  // A = P * (1 + r/4)^8
  const maturityAmount = Math.round(principal * Math.pow(1 + rate / 4, 8));
  const totalInterest = maturityAmount - principal;

  // 40% partial withdrawal allowed after 1 year
  const oneYearBalance = principal * Math.pow(1 + rate / 4, 4);
  const partialWithdrawalAllowed = Math.round(oneYearBalance * 0.4);

  // TDS under Section 194A is not mandated on Post Office MSSC if interest is below ₹40k/₹50k
  const tdsApplicable = totalInterest > 40000;
  const taxPayable = Math.round(totalInterest * slabRate);
  const netPostTaxGain = totalInterest - taxPayable;

  return {
    principalInr: principal,
    tenureYears: MSSC_TENURE_YEARS,
    interestRatePct: ratePct,
    maturityAmountInr: maturityAmount,
    totalInterestEarnedInr: totalInterest,
    partialWithdrawalAllowedInr: partialWithdrawalAllowed,
    netPostTaxGainInr: netPostTaxGain,
    tdsApplicable,
    notes: "2-Year Sovereign deposit for women/girls with 7.5% quarterly compounded return and 40% 1-year liquidity.",
  };
}

