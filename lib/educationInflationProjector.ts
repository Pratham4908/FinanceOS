export interface EducationGoalConfig {
  currentTuitionCostInr: number; // e.g. ₹35,00,000 today
  yearsUntilAdmission: number; // e.g. 10 years
  destination?: "domestic_india" | "study_abroad_usa_uk";
  educationInflationRatePct?: number; // e.g. 10.5%
  assumedInvestmentReturnCagrPct?: number; // e.g. 12% in Equity SIP
}

export interface EducationProjectionReport {
  destination: "domestic_india" | "study_abroad_usa_uk";
  yearsUntilAdmission: number;
  currentCostInr: number;
  futureRequiredCorpusInr: number;
  costInflationMultiplier: number;
  inflationRatePct: number;
  monthlySipRequiredInr: number;
  totalSelfInvestedInr: number;
  compoundedWealthGeneratedInr: number;
  educationLoanAlternativeCostInr: {
    interestPaidAt11Pct: number;
    totalLoanRepaymentInr: number;
    monthlyEmiInr: number;
  };
  recommendation: string;
}

export const DEFAULT_DOMESTIC_EDUCATION_INFLATION = 10.0;
export const DEFAULT_ABROAD_EDUCATION_INFLATION = 11.5; // Tuition inflation + USD/INR depreciation

/**
 * Projects Future Higher Education Costs with Double Inflation & Computes SIP Target.
 */
export function calculateEducationCorpus(config: EducationGoalConfig): EducationProjectionReport {
  const currentCost = Math.max(100000, config.currentTuitionCostInr);
  const years = Math.max(1, config.yearsUntilAdmission);
  const isAbroad = config.destination === "study_abroad_usa_uk";
  const inflationRate =
    config.educationInflationRatePct ||
    (isAbroad ? DEFAULT_ABROAD_EDUCATION_INFLATION : DEFAULT_DOMESTIC_EDUCATION_INFLATION);
  const iRate = inflationRate / 100;

  // FV = PV * (1 + i)^n
  const futureCorpus = Math.round(currentCost * Math.pow(1 + iRate, years));
  const multiplier = Number((futureCorpus / currentCost).toFixed(2));

  // Monthly SIP Calculation to accumulate futureCorpus:
  // FV = P * [((1 + r)^n - 1) / r] * (1 + r)
  const annualReturn = (config.assumedInvestmentReturnCagrPct || 12.0) / 100;
  const monthlyRate = annualReturn / 12;
  const totalMonths = years * 12;

  const fvFactor = ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate);
  const monthlySip = Math.round(futureCorpus / fvFactor);
  const totalSelfInvested = monthlySip * totalMonths;
  const wealthGains = Math.max(0, futureCorpus - totalSelfInvested);

  // If financed via 7-year Education Loan at 11% interest:
  const loanTenureMonths = 84;
  const loanRate = 0.11 / 12;
  const loanEmi =
    (futureCorpus * loanRate * Math.pow(1 + loanRate, loanTenureMonths)) /
    (Math.pow(1 + loanRate, loanTenureMonths) - 1);
  const totalLoanRepayment = Math.round(loanEmi * loanTenureMonths);
  const totalLoanInterest = Math.max(0, totalLoanRepayment - futureCorpus);

  return {
    destination: isAbroad ? "study_abroad_usa_uk" : "domestic_india",
    yearsUntilAdmission: years,
    currentCostInr: currentCost,
    futureRequiredCorpusInr: futureCorpus,
    costInflationMultiplier: multiplier,
    inflationRatePct: inflationRate,
    monthlySipRequiredInr: monthlySip,
    totalSelfInvestedInr: totalSelfInvested,
    compoundedWealthGeneratedInr: wealthGains,
    educationLoanAlternativeCostInr: {
      interestPaidAt11Pct: totalLoanInterest,
      totalLoanRepaymentInr: totalLoanRepayment,
      monthlyEmiInr: Math.round(loanEmi),
    },
    recommendation: `Target ₹${monthlySip.toLocaleString("en-IN")}/mo SIP to avoid ₹${totalLoanInterest.toLocaleString("en-IN")} in predatory education loan interest.`,
  };
}

