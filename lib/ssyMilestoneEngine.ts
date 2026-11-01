export interface SsyMilestoneInput {
  annualDepositInr: number; // ₹250 to ₹1,50,000 (capped at ₹1,50,000)
  girlChildCurrentAgeYears: number; // 0 to 10 years at account opening
  interestRatePct?: number; // Sovereign rate, default 8.20% p.a.
  taxSlabRatePct?: number; // For Section 80C tax saved calculation, default 30%
}

export interface SsyMilestoneReport {
  annualDepositInr: number;
  totalDeposit15YearsInr: number; // Deposits payable for 15 years
  totalInterestAccumulatedInr: number;
  maturityCorpusAt21YearsInr: number; // 21-year complete corpus
  partialWithdrawalEligibleAt18Inr: number; // 50% of balance at age 18 for higher education
  annualSection80cTaxSavedInr: number;
  taxStatus: 'EEE_100_PERCENT_EXEMPT';
  sovereignInterestRatePct: number;
  statutorySummary: string;
}

export const SSY_MAX_ANNUAL_DEPOSIT_INR = 150000;
export const SSY_MIN_ANNUAL_DEPOSIT_INR = 250;
export const SSY_DEFAULT_RATE_PCT = 8.20;
export const SSY_DEPOSIT_TENURE_YEARS = 15;
export const SSY_MATURITY_TENURE_YEARS = 21;

/**
 * Models Sukanya Samriddhi Yojana (SSY) 21-year compounding,
 * Section 80C deductions, and 50% higher education partial withdrawal at age 18.
 */
export function calculateSsyMilestone(input: SsyMilestoneInput): SsyMilestoneReport {
  const deposit = Math.min(
    SSY_MAX_ANNUAL_DEPOSIT_INR,
    Math.max(SSY_MIN_ANNUAL_DEPOSIT_INR, input.annualDepositInr)
  );
  const ratePct = input.interestRatePct ?? SSY_DEFAULT_RATE_PCT;
  const r = ratePct / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const childAge = Math.min(10, Math.max(0, input.girlChildCurrentAgeYears));

  let currentBalance = 0;
  let balanceAtAge18 = 0;
  let totalDeposits = 0;

  for (let year = 1; year <= SSY_MATURITY_TENURE_YEARS; year++) {
    // Deposits occur in first 15 years
    if (year <= SSY_DEPOSIT_TENURE_YEARS) {
      currentBalance += deposit;
      totalDeposits += deposit;
    }

    // Annual compounding interest
    currentBalance = currentBalance * (1 + r);

    // Track balance when child reaches 18
    const attainedAge = childAge + year;
    if (attainedAge === 18) {
      balanceAtAge18 = currentBalance;
    }
  }

  // If age 18 was already passed or not reached in loop, use year 18
  if (balanceAtAge18 === 0) {
    let tempBal = 0;
    for (let y = 1; y <= 18; y++) {
      if (y <= 15) tempBal += deposit;
      tempBal = tempBal * (1 + r);
    }
    balanceAtAge18 = tempBal;
  }

  const finalCorpus = Math.round(currentBalance);
  const totalInterest = finalCorpus - totalDeposits;
  const partialWithdrawal = Math.round(balanceAtAge18 * 0.50);
  const taxSaved80c = Math.round(deposit * slabRate);

  return {
    annualDepositInr: deposit,
    totalDeposit15YearsInr: totalDeposits,
    totalInterestAccumulatedInr: totalInterest,
    maturityCorpusAt21YearsInr: finalCorpus,
    partialWithdrawalEligibleAt18Inr: partialWithdrawal,
    annualSection80cTaxSavedInr: taxSaved80c,
    taxStatus: 'EEE_100_PERCENT_EXEMPT',
    sovereignInterestRatePct: ratePct,
    statutorySummary: `Deposit ₹${totalDeposits.toLocaleString('en-IN')} over 15 yrs to build a 100% TAX-FREE corpus of ₹${finalCorpus.toLocaleString('en-IN')} at 21 years (Gain: +₹${totalInterest.toLocaleString('en-IN')}). Up to ₹${partialWithdrawal.toLocaleString('en-IN')} (50%) eligible for higher education withdrawal at age 18!`,
  };
}
