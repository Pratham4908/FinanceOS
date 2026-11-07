/**
 * Feature 282: Post Office Recurring Deposit (PORD) 5-Year Advance Rebate & Loan Rules
 * Reference: National Savings Recurring Deposit Scheme 2019, Rule 8 & Rule 10.
 */

export interface PordInput {
  monthlyDenominationAmount: number; // e.g. ₹5,000
  monthsCompleted: number; // e.g. 18 months
  currentStandingBalance: number; // e.g. ₹95,000
  advanceInstallmentsPaidTogether: number; // e.g. 6 or 12 months in advance
  loanAmountRequested: number; // e.g. ₹40,000
  rdInterestRatePercent?: number; // 6.7% p.a.
}

export interface PordResult {
  statutoryTenureMonths: number; // 60 months
  currentInterestRatePercent: number; // 6.7%
  advanceRebateEarned: number; // Cash rebate for advance deposits
  isEligibleForLoan: boolean; // Requires >= 12 months deposits
  maxPermissibleLoanAmount: number; // 50% of credit standing
  approvedLoanAmount: number;
  loanInterestRatePercent: number; // RD rate + 2.0% (8.7%)
  annualLoanInterestPayable: number;
  maturityProjectedAt60Months: number;
  complianceGuidance: string;
}

const PORD_BASE_RATE = 6.7; // 6.7% p.a. compounded quarterly

export function evaluatePordRules(input: PordInput): PordResult {
  const {
    monthlyDenominationAmount,
    monthsCompleted,
    currentStandingBalance,
    advanceInstallmentsPaidTogether,
    loanAmountRequested,
    rdInterestRatePercent = PORD_BASE_RATE,
  } = input;

  // Advance deposit rebate under Rule 8:
  // For ₹1,000 monthly denomination: ₹40 rebate for 6 months; ₹100 rebate for 12 months
  // Formula: (denomination / 100) * (rebatePer100)
  // For 6 months: ₹4 per ₹100
  // For 12 months: ₹10 per ₹100
  let rebate = 0;
  if (advanceInstallmentsPaidTogether >= 12) {
    const unitsOf12 = Math.floor(advanceInstallmentsPaidTogether / 12);
    rebate += unitsOf12 * (monthlyDenominationAmount / 100) * 10;
    const remainder = advanceInstallmentsPaidTogether % 12;
    if (remainder >= 6) {
      rebate += (monthlyDenominationAmount / 100) * 4;
    }
  } else if (advanceInstallmentsPaidTogether >= 6) {
    rebate = (monthlyDenominationAmount / 100) * 4;
  }

  // Loan eligibility under Rule 10: After 12 months, up to 50% of balance
  const isEligibleForLoan = monthsCompleted >= 12 && currentStandingBalance > 0;
  const maxLoan = isEligibleForLoan ? Math.round(currentStandingBalance * 0.5) : 0;
  const approvedLoan = Math.min(loanAmountRequested, maxLoan);
  const loanRate = rdInterestRatePercent + 2.0; // +2% spread
  const annualLoanInterest = Math.round((approvedLoan * loanRate) / 100);

  // 60-month maturity value estimate:
  // Monthly SIP compounding quarterly at 6.7%
  // P * sum((1 + r/400)^(4 * t/12))
  const monthlyRate = Math.pow(1 + rdInterestRatePercent / 400, 1 / 3) - 1;
  let futureValue = 0;
  for (let m = 1; m <= 60; m++) {
    futureValue += monthlyDenominationAmount * Math.pow(1 + monthlyRate, m);
  }
  const maturityValue = Math.round(futureValue);

  return {
    statutoryTenureMonths: 60,
    currentInterestRatePercent: rdInterestRatePercent,
    advanceRebateEarned: rebate,
    isEligibleForLoan,
    maxPermissibleLoanAmount: maxLoan,
    approvedLoanAmount: approvedLoan,
    loanInterestRatePercent: loanRate,
    annualLoanInterestPayable: annualLoanInterest,
    maturityProjectedAt60Months: maturityValue,
    complianceGuidance: `Rule 8 & 10 PORD Engine: 5-year RD (6.7% quarterly compounded). Advance rebate credited: ₹${rebate.toLocaleString()}. ${
      isEligibleForLoan
        ? `Loan approved: ₹${approvedLoan.toLocaleString()} (within 50% cap ₹${maxLoan.toLocaleString()}) at ${loanRate}% p.a. (+2% over RD rate).`
        : 'Loan locked until completion of 12 monthly deposits.'
    }`,
  };
}

