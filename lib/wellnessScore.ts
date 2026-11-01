export interface WellnessPillar {
  id: "savings" | "debt" | "emergency" | "spending" | "investments";
  name: string;
  score: number; // 0 to 100
  weight: number; // Percentage
  status: "Excellent" | "Good" | "Needs Attention" | "Critical";
  tip: string;
  icon: string;
  color: string;
}

export interface WellnessRadarPoint {
  x: number;
  y: number;
  label: string;
  score: number;
}

export interface WellnessEvaluation {
  overallScore: number;
  grade: string;
  summary: string;
  pillars: WellnessPillar[];
  radarPoints: WellnessRadarPoint[];
}

export function computeWellnessBreakdown(params: {
  monthlyIncome: number;
  monthlySavings: number;
  totalDebt: number;
  liquidCash: number;
  monthlyExpenses: number;
  isOverBudget: boolean;
  investmentTotal: number;
}): WellnessEvaluation {
  const {
    monthlyIncome,
    monthlySavings,
    totalDebt,
    liquidCash,
    monthlyExpenses,
    isOverBudget,
    investmentTotal,
  } = params;

  // 1. Savings Velocity (0 - 100): Ideal is 20%+ savings rate
  const savingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 15;
  const savingsScore = Math.min(100, Math.max(20, Math.round(savingsRate * 4)));

  // 2. Debt Elimination (0 - 100): Lower debt relative to income is better
  const debtRatio = monthlyIncome > 0 ? (totalDebt / (monthlyIncome * 12)) * 100 : 0;
  const debtScore = totalDebt === 0 ? 98 : Math.max(25, Math.min(95, Math.round(100 - debtRatio * 1.5)));

  // 3. Emergency Runway (0 - 100): 6+ months expenses is 100
  const monthlyBurn = monthlyExpenses > 0 ? monthlyExpenses : 25000;
  const runwayMonths = liquidCash / monthlyBurn;
  const emergencyScore = Math.min(100, Math.max(15, Math.round((runwayMonths / 6) * 100)));

  // 4. Spending Discipline (0 - 100): Budget adherence
  const spendingScore = isOverBudget ? 52 : 92;

  // 5. Investment Growth (0 - 100): Wealth building assets
  const investmentScore = investmentTotal > 50000 ? 88 : investmentTotal > 10000 ? 70 : 45;

  const pillars: WellnessPillar[] = [
    {
      id: "savings",
      name: "Savings Velocity",
      score: savingsScore,
      weight: 25,
      status: savingsScore >= 80 ? "Excellent" : savingsScore >= 60 ? "Good" : "Needs Attention",
      tip: savingsScore >= 80 ? "Superb savings pace exceeding 20% of net income." : "Aim to automate a 20% sweep into savings each payday.",
      icon: "trending-up",
      color: "#10B981",
    },
    {
      id: "debt",
      name: "Debt Freedom",
      score: debtScore,
      weight: 20,
      status: debtScore >= 85 ? "Excellent" : debtScore >= 60 ? "Good" : "Needs Attention",
      tip: debtScore >= 85 ? "Debt footprint is well contained below safety limits." : "Accelerate payoff on highest APR credit accounts first.",
      icon: "shield-checkmark",
      color: "#3B82F6",
    },
    {
      id: "emergency",
      name: "Emergency Runway",
      score: emergencyScore,
      weight: 20,
      status: emergencyScore >= 80 ? "Excellent" : emergencyScore >= 50 ? "Good" : "Needs Attention",
      tip: emergencyScore >= 80 ? `Solid liquid cash cushion lasting ${runwayMonths.toFixed(1)} months.` : "Target building at least 3 to 6 months of living expenses.",
      icon: "umbrella",
      color: "#8B5CF6",
    },
    {
      id: "spending",
      name: "Budget Control",
      score: spendingScore,
      weight: 20,
      status: spendingScore >= 80 ? "Excellent" : "Needs Attention",
      tip: spendingScore >= 80 ? "Spending is comfortably within your monthly category limits." : "Recent spending has touched or exceeded category caps.",
      icon: "pie-chart",
      color: "#F59E0B",
    },
    {
      id: "investments",
      name: "Capital Growth",
      score: investmentScore,
      weight: 15,
      status: investmentScore >= 75 ? "Excellent" : investmentScore >= 55 ? "Good" : "Needs Attention",
      tip: investmentScore >= 75 ? "Disciplined compounding across diversified investment holdings." : "Kick off an automated recurring SIP into index funds.",
      icon: "leaf",
      color: "#06B6D4",
    },
  ];

  // Weighted score
  const overallScore = Math.round(
    pillars.reduce((acc, p) => acc + (p.score * p.weight) / 100, 0)
  );

  let grade = "A+";
  let summary = "Elite Financial Fortitude";
  if (overallScore >= 90) {
    grade = "A+";
    summary = "Sovereign Financial Architect";
  } else if (overallScore >= 80) {
    grade = "A";
    summary = "High Financial Resilience";
  } else if (overallScore >= 70) {
    grade = "B+";
    summary = "Disciplined Capital Builder";
  } else if (overallScore >= 60) {
    grade = "B";
    summary = "Developing Financial Stability";
  } else {
    grade = "C";
    summary = "Foundation Rebalancing Recommended";
  }

  // Calculate 5-point radar polygon coordinates (Center = 100, 100; Radius = 80)
  const centerX = 100;
  const centerY = 100;
  const maxRadius = 80;
  const angleStep = (2 * Math.PI) / 5;
  const startAngle = -Math.PI / 2; // Point 0 at the top

  const radarPoints: WellnessRadarPoint[] = pillars.map((p, index) => {
    const angle = startAngle + index * angleStep;
    const radius = (p.score / 100) * maxRadius;
    const x = Math.round(centerX + radius * Math.cos(angle));
    const y = Math.round(centerY + radius * Math.sin(angle));
    return {
      x,
      y,
      label: p.name,
      score: p.score,
    };
  });

  return {
    overallScore,
    grade,
    summary,
    pillars,
    radarPoints,
  };
}

