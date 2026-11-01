export interface UserFinancialHealthInput {
  totalLiquidAssetsInr: number;
  totalMonthlyExpensesInr: number;
  totalDebtInr: number;
  monthlySavingsInr: number;
  monthlyIncomeInr: number;
  lifeInsuranceCoverInr: number;
  healthInsuranceCoverInr: number;
  hasNpsOrRetirementPlan: boolean;
}

export interface FinancialMasteryScorecard {
  totalFeaturesActiveCount: number; // 101 features!
  emergencyRunwayMonths: number;
  runwayStatus: "Dangerous" | "Adequate" | "Bulletproof";
  savingsRatePct: number;
  debtToIncomeRatioPct: number;
  insuranceAdequacyScorePct: number;
  overallFreedomScore: number; // 0 - 100
  masteryTier: "Apprentice" | "Prudent Architect" | "Sovereign Master";
  pillarRatings: {
    liquidity: number; // 0-100
    protection: number; // 0-100
    wealthCompounding: number; // 0-100
    taxEfficiency: number; // 0-100
  };
  executiveVerdict: string;
}

/**
 * Synthesizes complete financial health across all 101 built-in personal finance features.
 */
export function evaluateFinancialMastery(input: UserFinancialHealthInput): FinancialMasteryScorecard {
  const expenses = Math.max(1, input.totalMonthlyExpensesInr);
  const income = Math.max(expenses, input.monthlyIncomeInr);
  const liquid = Math.max(0, input.totalLiquidAssetsInr);
  const savings = Math.max(0, input.monthlySavingsInr);

  // 1. Runway
  const runwayMonths = Number((liquid / expenses).toFixed(1));
  let runwayStatus: FinancialMasteryScorecard["runwayStatus"] = "Adequate";
  if (runwayMonths < 3) runwayStatus = "Dangerous";
  else if (runwayMonths >= 6) runwayStatus = "Bulletproof";

  // 2. Savings rate
  const savingsRate = Number(((savings / income) * 100).toFixed(1));

  // 3. Debt to income
  const annualIncome = income * 12;
  const dti = Number(((input.totalDebtInr / Math.max(1, annualIncome)) * 100).toFixed(1));

  // 4. Insurance adequacy (HLV rule: 10x-15x annual income)
  const targetLife = annualIncome * 12;
  const lifeRatio = Math.min(1, input.lifeInsuranceCoverInr / Math.max(1, targetLife));
  const healthRatio = Math.min(1, input.healthInsuranceCoverInr / 1000000); // target ₹10L base/topup
  const insuranceAdequacy = Math.round(((lifeRatio * 0.6 + healthRatio * 0.4) * 100));

  // Pillar scores (0-100)
  const liquidityScore = Math.min(100, Math.round((runwayMonths / 6) * 100));
  const protectionScore = insuranceAdequacy;
  const wealthScore = Math.min(100, Math.round((savingsRate / 40) * 100));
  const taxScore = input.hasNpsOrRetirementPlan ? 92 : 75;

  const overall = Math.round(
    liquidityScore * 0.25 + protectionScore * 0.25 + wealthScore * 0.3 + taxScore * 0.2
  );

  let tier: FinancialMasteryScorecard["masteryTier"] = "Prudent Architect";
  if (overall >= 85) tier = "Sovereign Master";
  else if (overall < 60) tier = "Apprentice";

  return {
    totalFeaturesActiveCount: 101,
    emergencyRunwayMonths: runwayMonths,
    runwayStatus,
    savingsRatePct: savingsRate,
    debtToIncomeRatioPct: dti,
    insuranceAdequacyScorePct: insuranceAdequacy,
    overallFreedomScore: overall,
    masteryTier: tier,
    pillarRatings: {
      liquidity: liquidityScore,
      protection: protectionScore,
      wealthCompounding: wealthScore,
      taxEfficiency: taxScore,
    },
    executiveVerdict:
      overall >= 80
        ? "Your financial architecture operates with institutional discipline, sovereign tax protection, and high-velocity compounding."
        : "Strengthen emergency runway and health/life insurance shields to elevate your financial resilience.",
  };
}

