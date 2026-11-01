export interface EpfParameters {
  currentAge: number;
  currentEpfCorpus: number;
  basicSalaryMonthly: number;
  annualSalaryHikePct: number;
  retirementAge?: number; // default 58
  annualEpfInterestPct?: number; // currently 8.25% p.a.
}

export interface EpfProjectionPoint {
  age: number;
  year: number;
  annualEmployeeContribution: number;
  annualEmployerEpfContribution: number;
  annualInterestEarned: number;
  closingBalance: number;
}

export interface EpfReport {
  retirementAge: number;
  finalCorpusAtRetirement: number;
  totalEmployeeContributed: number;
  totalEmployerContributed: number;
  totalInterestEarned: number;
  interestToContributionRatio: number; // e.g. 2.5x
  timeline: EpfProjectionPoint[];
}

export const CURRENT_EPF_RATE_PCT = 8.25; // EPFO FY 2023-24 / 2024-25 declared rate

/**
 * Calculates long-term EPF compounding with annual increment and 8.25% rate.
 */
export function calculateEpfProjection(params: EpfParameters): EpfReport {
  const currentAge = Math.max(18, params.currentAge);
  const retirementAge = params.retirementAge || 58;
  const hikeRate = (params.annualSalaryHikePct || 7) / 100;
  const interestRate = (params.annualEpfInterestPct || CURRENT_EPF_RATE_PCT) / 100;

  let balance = Math.max(0, params.currentEpfCorpus);
  let currentBasicMonthly = Math.max(1000, params.basicSalaryMonthly);

  let totalEmployee = 0;
  let totalEmployer = 0;
  let totalInterest = 0;
  const timeline: EpfProjectionPoint[] = [];
  const currentYear = new Date().getFullYear();

  for (let age = currentAge; age <= retirementAge; age++) {
    // Employee share: 12% of basic
    const annualEmployee = Math.round(currentBasicMonthly * 0.12 * 12);
    // Employer share to EPF: 3.67% of basic (remaining 8.33% goes to EPS pension pool)
    const annualEmployer = Math.round(currentBasicMonthly * 0.0367 * 12);

    const totalAnnualDeposit = annualEmployee + annualEmployer;
    totalEmployee += annualEmployee;
    totalEmployer += annualEmployer;

    // EPF interest is computed monthly, approximately balance + half-year deposit
    const interestForYear = Math.round((balance + totalAnnualDeposit / 2) * interestRate);
    totalInterest += interestForYear;

    balance += totalAnnualDeposit + interestForYear;

    timeline.push({
      age,
      year: currentYear + (age - currentAge),
      annualEmployeeContribution: annualEmployee,
      annualEmployerEpfContribution: annualEmployer,
      annualInterestEarned: interestForYear,
      closingBalance: Math.round(balance),
    });

    // Apply annual salary increment for next year
    currentBasicMonthly = Math.round(currentBasicMonthly * (1 + hikeRate));
  }

  const interestToContributionRatio =
    totalEmployee + totalEmployer > 0
      ? Number((totalInterest / (totalEmployee + totalEmployer)).toFixed(1))
      : 0;

  return {
    retirementAge,
    finalCorpusAtRetirement: Math.round(balance),
    totalEmployeeContributed: totalEmployee,
    totalEmployerContributed: totalEmployer,
    totalInterestEarned: totalInterest,
    interestToContributionRatio,
    timeline,
  };
}

