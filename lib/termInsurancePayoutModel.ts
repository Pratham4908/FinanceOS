export interface TermInsurancePayoutInput {
  totalSumAssuredInr: number; // e.g. ₹1,50,00,000 (1.5 Cr)
  lumpSumPercentage?: number; // e.g. 50% upfront
  monthlyIncomeTenureYears?: number; // e.g. 10 years (120 months)
  annualMonthlyIncomeEscalationPct?: number; // e.g. 10% annual increase to hedge inflation
  familyExpectedInflationPct?: number; // e.g. 6.0%
}

export interface TermInsurancePayoutReport {
  totalSumAssuredInr: number;
  upfrontLumpSumInr: number;
  initialMonthlyIncomeInr: number;
  terminalYearMonthlyIncomeInr: number;
  totalMonthlyPayoutsDeliveredInr: number;
  cumulativeTotalReceivedInr: number; // Lump sum + all staggered payments
  surplusBenefitAboveBaseSumInr: number;
  nomineeFinancialRunwayYears: number;
  protectionVerdict: string;
}

export const DEFAULT_LUMP_SUM_PCT = 50;
export const DEFAULT_INCOME_TENURE_YEARS = 10;
export const DEFAULT_ESCALATION_PCT = 10;

/**
 * Models and compares Term Life Insurance payout structures:
 * Traditional Lump Sum vs Staggered Escalating Monthly Income Inflation Shield.
 */
export function modelTermInsurancePayout(input: TermInsurancePayoutInput): TermInsurancePayoutReport {
  const sum = Math.max(1000000, input.totalSumAssuredInr);
  const lumpPct = input.lumpSumPercentage ?? DEFAULT_LUMP_SUM_PCT;
  const tenureYears = input.monthlyIncomeTenureYears ?? DEFAULT_INCOME_TENURE_YEARS;
  const escalationRate = (input.annualMonthlyIncomeEscalationPct ?? DEFAULT_ESCALATION_PCT) / 100;

  const upfrontLumpSum = Math.round(sum * (lumpPct / 100));
  const staggeredPool = sum - upfrontLumpSum;

  // Staggered base monthly payment before annual escalations
  // Sum of geometric series for 10 years where each year has 12 monthly payments of M * (1+g)^(t-1)
  let sumOfEscalationFactors = 0;
  for (let t = 0; t < tenureYears; t++) {
    sumOfEscalationFactors += 12 * Math.pow(1 + escalationRate, t);
  }

  const initialMonthly = Math.round(staggeredPool / sumOfEscalationFactors);
  const terminalMonthly = Math.round(initialMonthly * Math.pow(1 + escalationRate, tenureYears - 1));

  let totalMonthlyPayouts = 0;
  for (let t = 0; t < tenureYears; t++) {
    const monthlyForYear = initialMonthly * Math.pow(1 + escalationRate, t);
    totalMonthlyPayouts += Math.round(monthlyForYear * 12);
  }

  const cumulativeTotal = upfrontLumpSum + totalMonthlyPayouts;
  const surplus = Math.max(0, cumulativeTotal - sum);

  return {
    totalSumAssuredInr: sum,
    upfrontLumpSumInr: upfrontLumpSum,
    initialMonthlyIncomeInr: initialMonthly,
    terminalYearMonthlyIncomeInr: terminalMonthly,
    totalMonthlyPayoutsDeliveredInr: totalMonthlyPayouts,
    cumulativeTotalReceivedInr: cumulativeTotal,
    surplusBenefitAboveBaseSumInr: surplus,
    nomineeFinancialRunwayYears: tenureYears,
    protectionVerdict: `Delivers ₹${upfrontLumpSum.toLocaleString('en-IN')} upfront debt-clearance cash + guaranteed ₹${initialMonthly.toLocaleString('en-IN')}/mo rising to ₹${terminalMonthly.toLocaleString('en-IN')}/mo over ${tenureYears} years. Eliminates reinvestment risks for dependents.`,
  };
}

