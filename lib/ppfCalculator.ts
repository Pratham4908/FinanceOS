export interface PpfParameters {
  annualDeposit: number; // ₹500 to ₹1,50,000
  depositFrequency?: "annual_lump_sum_april" | "monthly"; // April 1-5 yields maximum interest
  tenureYears?: number; // 15 years base, 20, 25, 30 with extensions
  annualRatePct?: number; // currently 7.1% sovereign rate
}

export interface PpfYearProjection {
  yearNumber: number;
  financialYear: string;
  openingBalance: number;
  depositThisYear: number;
  interestEarned: number;
  closingBalance: number;
  loanAvailable: number; // 25% of balance at end of 2nd preceding year (yrs 3 to 6)
  partialWithdrawalEligible: number; // 50% limit from 7th financial year onwards
}

export interface PpfReport {
  tenureYears: number;
  annualDeposit: number;
  totalPrincipalInvested: number;
  maturityCorpus: number;
  totalTaxFreeInterest: number;
  wealthMultiplierRatio: number; // e.g. 2.1x
  annual80cTaxShield: number; // ₹1,50,000 * 30% + 4% cess = ₹46,800
  totalTaxSavedOverTenure: number;
  aprilTimingBonusVsLateDeposit: number; // extra interest earned by depositing before 5th April
  schedule: PpfYearProjection[];
}

export const CURRENT_PPF_RATE_PCT = 7.1;
export const MAX_PPF_ANNUAL_DEPOSIT = 150000;
export const MIN_PPF_ANNUAL_DEPOSIT = 500;

/**
 * Calculates Public Provident Fund (PPF) 15-Year EEE Sovereign Compounding Matrix.
 * 100% Tax-Exempt under Section 10(11) (Exempt-Exempt-Exempt).
 */
export function calculatePpfProjection(params: PpfParameters): PpfReport {
  const deposit = Math.min(
    MAX_PPF_ANNUAL_DEPOSIT,
    Math.max(MIN_PPF_ANNUAL_DEPOSIT, params.annualDeposit)
  );
  const tenure = Math.max(15, params.tenureYears || 15);
  const rate = (params.annualRatePct ?? CURRENT_PPF_RATE_PCT) / 100;
  const isAprilDeposit = params.depositFrequency !== "monthly";

  let balance = 0;
  let totalInvested = 0;
  let totalInterest = 0;
  const schedule: PpfYearProjection[] = [];
  const startYear = new Date().getFullYear();

  for (let year = 1; year <= tenure; year++) {
    const openingBalance = balance;
    const depositThisYear = deposit;
    totalInvested += depositThisYear;

    // In PPF: If deposited by April 5th, interest is earned on full deposit for 12 months.
    // If monthly, interest is earned proportionally each month on the 5th.
    let interestEarned = 0;
    if (isAprilDeposit) {
      interestEarned = Math.round((openingBalance + depositThisYear) * rate);
    } else {
      // Monthly installment = deposit / 12
      const monthlyAmt = depositThisYear / 12;
      let runningBal = openingBalance;
      let yearlyInt = 0;
      for (let m = 0; m < 12; m++) {
        runningBal += monthlyAmt;
        yearlyInt += (runningBal * rate) / 12;
      }
      interestEarned = Math.round(yearlyInt);
    }

    const closingBalance = openingBalance + depositThisYear + interestEarned;
    balance = closingBalance;
    totalInterest += interestEarned;

    // Loan eligibility: From 3rd to 6th FY (25% of balance at end of 2nd preceding FY)
    let loanAvailable = 0;
    if (year >= 3 && year <= 6 && schedule.length >= 2) {
      loanAvailable = Math.round(schedule[year - 3].closingBalance * 0.25);
    }

    // Partial withdrawal eligibility: From 7th FY onwards (50% of balance at end of 4th preceding or 1st preceding, whichever lower)
    let partialWithdrawalEligible = 0;
    if (year >= 7 && schedule.length >= 4) {
      const bal4thPreceding = schedule[year - 5].closingBalance;
      const bal1stPreceding = schedule[year - 2].closingBalance;
      partialWithdrawalEligible = Math.round(Math.min(bal4thPreceding, bal1stPreceding) * 0.5);
    }

    schedule.push({
      yearNumber: year,
      financialYear: `FY ${startYear + year - 1}-${(startYear + year).toString().slice(-2)}`,
      openingBalance,
      depositThisYear,
      interestEarned,
      closingBalance,
      loanAvailable,
      partialWithdrawalEligible,
    });
  }

  // Calculate timing bonus of April 5th vs March 31st end-of-year deposit
  // If deposited late at year end, deposit earns 0 interest in year 1
  const lateDepositInterest = Math.round(
    deposit *
      (((Math.pow(1 + rate, tenure) - 1) / rate) - tenure)
  );
  const aprilTimingBonusVsLateDeposit = Math.max(0, totalInterest - lateDepositInterest);

  // 80C Tax shield (30% bracket + 4% cess = 31.2%)
  const annual80cTaxShield = Math.round(deposit * 0.312);
  const totalTaxSavedOverTenure = annual80cTaxShield * tenure;

  return {
    tenureYears: tenure,
    annualDeposit: deposit,
    totalPrincipalInvested: Math.round(totalInvested),
    maturityCorpus: Math.round(balance),
    totalTaxFreeInterest: Math.round(totalInterest),
    wealthMultiplierRatio: Number((balance / totalInvested).toFixed(2)),
    annual80cTaxShield,
    totalTaxSavedOverTenure,
    aprilTimingBonusVsLateDeposit,
    schedule,
  };
}

