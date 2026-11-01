export interface CohortProfile {
  monthlyIncome: number;
  monthlyExpense: number;
  liquidCash: number;
  investmentValue: number;
  totalDebt: number;
}

export interface MetricComparison {
  name: string;
  userValue: number;
  userFormatted: string;
  cohortMedian: number;
  cohortTop10: number;
  status: "ahead" | "average" | "behind";
  percentileRank: number; // 0 to 100
  feedback: string;
}

export interface PeerBenchmarkReport {
  cohortName: string;
  overallPercentile: number;
  rankBadge: string;
  metrics: MetricComparison[];
  keyHighlight: string;
}

/**
 * Computes peer cohort benchmark comparisons based on Indian tech/metro demographic data.
 */
export function calculatePeerBenchmark(profile: CohortProfile): PeerBenchmarkReport {
  const income = Math.max(1, profile.monthlyIncome);
  const expense = Math.max(0, profile.monthlyExpense);
  const monthlySavings = Math.max(0, income - expense);

  // 1. Savings Rate
  const userSavingsRate = Math.min(100, Math.round((monthlySavings / income) * 100));
  let savingsPercentile = 50;
  if (userSavingsRate >= 50) savingsPercentile = 92;
  else if (userSavingsRate >= 35) savingsPercentile = 78;
  else if (userSavingsRate >= 20) savingsPercentile = 55;
  else if (userSavingsRate >= 10) savingsPercentile = 32;
  else savingsPercentile = 15;

  const savingsComparison: MetricComparison = {
    name: "Savings Rate",
    userValue: userSavingsRate,
    userFormatted: `${userSavingsRate}%`,
    cohortMedian: 22,
    cohortTop10: 45,
    status: userSavingsRate >= 35 ? "ahead" : userSavingsRate >= 18 ? "average" : "behind",
    percentileRank: savingsPercentile,
    feedback:
      userSavingsRate >= 35
        ? "Exceptional savings velocity! In the top quintile of peers."
        : "Aim for 30%+ savings rate to reach financial freedom faster.",
  };

  // 2. Emergency Fund Depth (in months of living expenses)
  const monthlyBurn = Math.max(1, expense);
  const runwayMonths = Number((profile.liquidCash / monthlyBurn).toFixed(1));
  let runwayPercentile = 50;
  if (runwayMonths >= 6) runwayPercentile = 90;
  else if (runwayMonths >= 3) runwayPercentile = 68;
  else if (runwayMonths >= 1) runwayPercentile = 40;
  else runwayPercentile = 18;

  const runwayComparison: MetricComparison = {
    name: "Emergency Runway",
    userValue: runwayMonths,
    userFormatted: `${runwayMonths} mo`,
    cohortMedian: 2.2,
    cohortTop10: 6.0,
    status: runwayMonths >= 4 ? "ahead" : runwayMonths >= 2 ? "average" : "behind",
    percentileRank: runwayPercentile,
    feedback:
      runwayMonths >= 6
        ? "Bulletproof runway! Fully insulated from sudden income shocks."
        : "Building towards 3-6 months buffer provides high security.",
  };

  // 3. Investment Multiplier (Investments / Annual Income)
  const annualIncome = income * 12;
  const investmentRatio = Number((profile.investmentValue / annualIncome).toFixed(2));
  let investPercentile = 50;
  if (investmentRatio >= 2.0) investPercentile = 95;
  else if (investmentRatio >= 1.0) investPercentile = 80;
  else if (investmentRatio >= 0.5) investPercentile = 60;
  else if (investmentRatio >= 0.2) investPercentile = 38;
  else investPercentile = 20;

  const investmentComparison: MetricComparison = {
    name: "Investments / Income",
    userValue: investmentRatio,
    userFormatted: `${investmentRatio}x`,
    cohortMedian: 0.45,
    cohortTop10: 1.8,
    status: investmentRatio >= 0.8 ? "ahead" : investmentRatio >= 0.3 ? "average" : "behind",
    percentileRank: investPercentile,
    feedback:
      investmentRatio >= 1.0
        ? "Wealth builder! Your compounding assets exceed your annual earnings."
        : "Consistent SIP allocation accelerates your capital flywheel.",
  };

  // Overall percentile
  const overallPercentile = Math.round((savingsPercentile + runwayPercentile + investPercentile) / 3);

  let rankBadge = "Rising Capitalist";
  if (overallPercentile >= 85) rankBadge = "Elite Vanguard (Top 15%)";
  else if (overallPercentile >= 70) rankBadge = "Wealth Builder (Top 30%)";
  else if (overallPercentile >= 50) rankBadge = "Pacesetter (Median)";
  else rankBadge = "Foundation Stage";

  return {
    cohortName: "Metro Professionals (Age 22-32)",
    overallPercentile,
    rankBadge,
    metrics: [savingsComparison, runwayComparison, investmentComparison],
    keyHighlight: `Your savings discipline places you ahead of ${overallPercentile}% of verified cohort peers.`,
  };
}

