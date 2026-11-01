export interface RunwayScenarioResult {
  scenarioId: "job_loss" | "medical_emergency" | "inflation_spike";
  name: string;
  description: string;
  simulatedCash: number;
  simulatedMonthlyBurn: number;
  runwayMonths: number;
  status: "Fortress" | "Solid" | "Vulnerable" | "Critical";
  impactSummary: string;
}

export interface EmergencyRunwayReport {
  liquidCash: number;
  essentialMonthlyExpenses: number;
  discretionaryExpenses: number;
  baselineRunwayMonths: number;
  tier: "Fortress" | "Solid" | "Vulnerable" | "Critical";
  tierColor: string;
  scenarios: RunwayScenarioResult[];
}

export function computeEmergencyRunwayReport(params: {
  liquidCash: number;
  essentialMonthlyExpenses: number;
  discretionaryExpenses?: number;
}): EmergencyRunwayReport {
  const { liquidCash, essentialMonthlyExpenses } = params;
  const discretionary = params.discretionaryExpenses ?? Math.round(essentialMonthlyExpenses * 0.35);

  const baselineBurn = Math.max(1000, essentialMonthlyExpenses + discretionary);
  const baselineRunwayMonths = Math.round((liquidCash / baselineBurn) * 10) / 10;

  let tier: EmergencyRunwayReport["tier"] = "Solid";
  let tierColor = "#3B82F6";

  if (baselineRunwayMonths >= 6) {
    tier = "Fortress";
    tierColor = "#10B981";
  } else if (baselineRunwayMonths >= 3) {
    tier = "Solid";
    tierColor = "#3B82F6";
  } else if (baselineRunwayMonths >= 1) {
    tier = "Vulnerable";
    tierColor = "#F59E0B";
  } else {
    tier = "Critical";
    tierColor = "#F43F5E";
  }

  // 1. Scenario: Job loss (0 discretionary, essentials only)
  const jobLossBurn = Math.max(1000, essentialMonthlyExpenses);
  const jobLossRunway = Math.round((liquidCash / jobLossBurn) * 10) / 10;

  // 2. Scenario: Medical Emergency (instant 100k outflow)
  const medEmergencyCash = Math.max(0, liquidCash - 100000);
  const medRunway = Math.round((medEmergencyCash / baselineBurn) * 10) / 10;

  // 3. Scenario: Inflation / Rent Hike (+20% living costs)
  const inflationBurn = Math.round(baselineBurn * 1.2);
  const inflationRunway = Math.round((liquidCash / inflationBurn) * 10) / 10;

  const getStatus = (months: number): RunwayScenarioResult["status"] => {
    if (months >= 6) return "Fortress";
    if (months >= 3) return "Solid";
    if (months >= 1) return "Vulnerable";
    return "Critical";
  };

  const scenarios: RunwayScenarioResult[] = [
    {
      scenarioId: "job_loss",
      name: "Sudden Income Halt (Barebones Mode)",
      description: "Cutting non-essentials and operating strictly on essential needs.",
      simulatedCash: liquidCash,
      simulatedMonthlyBurn: jobLossBurn,
      runwayMonths: jobLossRunway,
      status: getStatus(jobLossRunway),
      impactSummary: `Runway extends to ${jobLossRunway} months by halting discretionary outlays.`,
    },
    {
      scenarioId: "medical_emergency",
      name: "Emergency Outflow (-₹1,00,000)",
      description: "Simulating an immediate unplanned critical debit.",
      simulatedCash: medEmergencyCash,
      simulatedMonthlyBurn: baselineBurn,
      runwayMonths: medRunway,
      status: getStatus(medRunway),
      impactSummary: `After ₹1.0L shock, cash buffer preserves ${medRunway} months of baseline living.`,
    },
    {
      scenarioId: "inflation_spike",
      name: "Living Cost Surge (+20%)",
      description: "Rent, utilities, and grocery price index increases by 20%.",
      simulatedCash: liquidCash,
      simulatedMonthlyBurn: inflationBurn,
      runwayMonths: inflationRunway,
      status: getStatus(inflationRunway),
      impactSummary: `Monthly burn escalates to ₹${inflationBurn.toLocaleString("en-IN")}, yielding ${inflationRunway} months.`,
    },
  ];

  return {
    liquidCash,
    essentialMonthlyExpenses,
    discretionaryExpenses: discretionary,
    baselineRunwayMonths,
    tier,
    tierColor,
    scenarios,
  };
}

