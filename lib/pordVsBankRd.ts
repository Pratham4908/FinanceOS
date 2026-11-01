export interface PordVsBankRdInput {
  monthlyDepositInr: number; // e.g. ₹10,000/mo
  pordRatePct?: number; // 6.70% p.a. compounded quarterly
  bankRdRatePct?: number; // 6.50% p.a.
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface PordVsBankRdReport {
  monthlyDepositInr: number;
  tenureYears: number; // 5 years (60 months)
  totalDepositedInr: number; // monthly * 60
  pordMaturityInr: number;
  pordTotalInterestInr: number;
  pordLoanAvailableAfter1YrInr: number; // Up to 50% of 1st year balance
  bankRdMaturityInr: number;
  bankRdTotalInterestInr: number;
  bankRdTdsDeductedInr: number; // Sec 194A TDS
  postOfficeSovereignSpreadInr: number;
  sovereignAdvisory: string;
}

export const PORD_DEFAULT_RATE_PCT = 6.70;
export const BANK_RD_DEFAULT_RATE_PCT = 6.50;
export const RD_TENURE_MONTHS = 60;

/**
 * Compares 5-Year Post Office Recurring Deposit (PORD) vs Commercial Bank Recurring Deposit (RD).
 */
export function comparePordVsBankRd(input: PordVsBankRdInput): PordVsBankRdReport {
  const m = Math.max(100, input.monthlyDepositInr);
  const pordRate = (input.pordRatePct ?? PORD_DEFAULT_RATE_PCT) / 100;
  const bankRate = (input.bankRdRatePct ?? BANK_RD_DEFAULT_RATE_PCT) / 100;
  const totalDeposited = m * RD_TENURE_MONTHS;

  // Monthly deposit compounding formula quarterly:
  // For each installment k from 1 to 60, months remaining = 61 - k
  // FV_k = m * (1 + r/4)^(quarters remaining)
  let pordMaturity = 0;
  let bankMaturity = 0;

  for (let k = 1; k <= RD_TENURE_MONTHS; k++) {
    const quartersRemaining = (RD_TENURE_MONTHS - k + 1) / 3;
    pordMaturity += m * Math.pow(1 + pordRate / 4, quartersRemaining);
    bankMaturity += m * Math.pow(1 + bankRate / 4, quartersRemaining);
  }

  pordMaturity = Math.round(pordMaturity);
  bankMaturity = Math.round(bankMaturity);

  const pordInterest = pordMaturity - totalDeposited;
  const bankInterest = bankMaturity - totalDeposited;

  // 1-year PORD balance for 50% loan eligibility
  let oneYearBalance = 0;
  for (let k = 1; k <= 12; k++) {
    const quartersRemaining = (12 - k + 1) / 3;
    oneYearBalance += m * Math.pow(1 + pordRate / 4, quartersRemaining);
  }
  const pordLoanAvailable = Math.round(oneYearBalance * 0.50);

  // Bank TDS under Section 194A (10% if interest exceeds ₹40,000 threshold)
  const bankTds = bankInterest > 40000 ? Math.round(bankInterest * 0.10) : 0;
  const spread = pordMaturity - bankMaturity;

  return {
    monthlyDepositInr: m,
    tenureYears: 5,
    totalDepositedInr: totalDeposited,
    pordMaturityInr: pordMaturity,
    pordTotalInterestInr: pordInterest,
    pordLoanAvailableAfter1YrInr: pordLoanAvailable,
    bankRdMaturityInr: bankMaturity,
    bankRdTotalInterestInr: bankInterest,
    bankRdTdsDeductedInr: bankTds,
    postOfficeSovereignSpreadInr: spread,
    sovereignAdvisory:
      'PORD features zero counter TDS deductions and provides a 50% liquidity loan after 12 months at PORD rate + 2%. 100% Sovereign backing.',
  };
}

