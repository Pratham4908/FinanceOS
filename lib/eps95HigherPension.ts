export interface Eps95Input {
  actualAverageMonthlySalary60MonthsInr: number; // e.g. ₹85,000
  pensionableServiceYears: number; // e.g. 30 years
  retirementAgeYears?: number; // default 58 (EPS pension age)
}

export interface Eps95Report {
  pensionableSalaryActualInr: number;
  statutoryWageCeilingInr: number; // ₹15,000
  pensionableServiceYears: number;
  bonusServiceYearsAdded: number; // 2 years if service >= 20
  effectivePensionableService: number;
  monthlyPensionOnStatutoryCeilingInr: number; // Based on ₹15k
  monthlyPensionOnActualSalaryInr: number; // Based on actual salary
  monthlyPensionIncrementInr: number;
  estimatedEpfToEpsTransferDemandInr: number; // Arrears to transfer
  breakEvenRecoveryMonths: number;
  strategicAdvisory: string;
}

export const EPS_STATUTORY_WAGE_CEILING_INR = 15000;
export const EPS_PENSION_DIVISOR = 70;

/**
 * Calculates Employees' Pension Scheme 1995 (EPS-95) higher pension on actual wages
 * vs ₹15,000 statutory cap pursuant to the Supreme Court 2022 landmark judgment.
 */
export function calculateEps95HigherPension(input: Eps95Input): Eps95Report {
  const actualSalary = Math.max(1000, input.actualAverageMonthlySalary60MonthsInr);
  const rawService = Math.max(1, input.pensionableServiceYears);
  const bonusYears = rawService >= 20 ? 2 : 0;
  const effectiveService = rawService + bonusYears;

  // Formula: (Service * Salary) / 70
  const pensionCapped = Math.round((effectiveService * EPS_STATUTORY_WAGE_CEILING_INR) / EPS_PENSION_DIVISOR);
  const pensionActual = Math.round((effectiveService * actualSalary) / EPS_PENSION_DIVISOR);
  const pensionIncrement = Math.max(0, pensionActual - pensionCapped);

  // Approximate past PF to EPS transfer demand (8.33% of excess wages + 1.16% over service years with compounding)
  const monthlyExcessWage = Math.max(0, actualSalary - EPS_STATUTORY_WAGE_CEILING_INR);
  const transferDemand = Math.round(monthlyExcessWage * 0.0949 * 12 * (rawService * 0.6) * 1.8);
  const breakEvenMonths = pensionIncrement > 0 ? Math.ceil(transferDemand / pensionIncrement) : 0;

  return {
    pensionableSalaryActualInr: actualSalary,
    statutoryWageCeilingInr: EPS_STATUTORY_WAGE_CEILING_INR,
    pensionableServiceYears: rawService,
    bonusServiceYearsAdded: bonusYears,
    effectivePensionableService: effectiveService,
    monthlyPensionOnStatutoryCeilingInr: pensionCapped,
    monthlyPensionOnActualSalaryInr: pensionActual,
    monthlyPensionIncrementInr: pensionIncrement,
    estimatedEpfToEpsTransferDemandInr: transferDemand,
    breakEvenRecoveryMonths: breakEvenMonths,
    strategicAdvisory: `HIGHER PENSION OPTION: Monthly pension jumps from ₹${pensionCapped.toLocaleString('en-IN')} to ₹${pensionActual.toLocaleString('en-IN')} (+₹${pensionIncrement.toLocaleString('en-IN')}/mo lifelong). Requires transferring ~₹${transferDemand.toLocaleString('en-IN')} from EPF. Break-even: ~${Math.round(breakEvenMonths / 12)} years.`,
  };
}
