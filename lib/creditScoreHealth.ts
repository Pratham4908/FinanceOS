export interface CreditProfileInput {
  totalCreditLimitInr: number; // e.g. ₹5,00,000 across all cards
  totalCurrentOutstandingInr: number; // e.g. ₹1,20,000
  onTimePaymentPercentage: number; // e.g. 99% (35% weight)
  creditAgeYears: number; // e.g. 6.5 years (15% weight)
  numberOfHardInquiriesPast12Months: number; // e.g. 2 (10% weight)
  hasMixedCredit: boolean; // personal/auto/home loan + credit card (10% weight)
}

export interface CreditScoreReport {
  creditUtilizationRatioPct: number;
  utilizationRating: "Excellent (<30%)" | "Warning (30-50%)" | "Critical Danger (>50%)";
  estimatedCibilScoreRange: string; // e.g. "780 - 810"
  scoreHealthStatus: "Elite" | "Good" | "Needs Attention" | "High Risk";
  maxRecommendedCardSpendInr: number; // 30% limit
  actionableInsights: string[];
}

/**
 * Evaluates Credit Score Health and Credit Utilization Ratio (CUR) Sentinel.
 */
export function evaluateCreditScoreHealth(profile: CreditProfileInput): CreditScoreReport {
  const limit = Math.max(1000, profile.totalCreditLimitInr);
  const spent = Math.max(0, profile.totalCurrentOutstandingInr);
  const curPct = Number(((spent / limit) * 100).toFixed(1));

  let utilizationRating: CreditScoreReport["utilizationRating"] = "Excellent (<30%)";
  if (curPct > 50) {
    utilizationRating = "Critical Danger (>50%)";
  } else if (curPct >= 30) {
    utilizationRating = "Warning (30-50%)";
  }

  // Scoring heuristic (300 to 900 scale)
  let score = 750;

  // Utilization impact (-50 to +40)
  if (curPct <= 10) score += 40;
  else if (curPct <= 30) score += 20;
  else if (curPct <= 50) score -= 25;
  else score -= 60;

  // On-time payment impact (35% weight)
  if (profile.onTimePaymentPercentage >= 99) score += 35;
  else if (profile.onTimePaymentPercentage >= 95) score -= 20;
  else score -= 80;

  // Credit age impact
  if (profile.creditAgeYears >= 5) score += 25;
  else if (profile.creditAgeYears >= 2) score += 10;
  else score -= 10;

  // Inquiries impact
  if (profile.numberOfHardInquiriesPast12Months <= 1) score += 10;
  else if (profile.numberOfHardInquiriesPast12Months > 4) score -= 30;

  // Credit mix
  if (profile.hasMixedCredit) score += 15;

  score = Math.min(900, Math.max(300, score));

  let status: CreditScoreReport["scoreHealthStatus"] = "Good";
  if (score >= 780) status = "Elite";
  else if (score >= 720) status = "Good";
  else if (score >= 650) status = "Needs Attention";
  else status = "High Risk";

  const lowerBound = Math.max(300, score - 15);
  const upperBound = Math.min(900, score + 15);

  const insights: string[] = [];
  if (curPct > 30) {
    insights.push(`Your Credit Utilization Ratio is ${curPct}%. Keep it below 30% (₹${Math.round(limit * 0.3).toLocaleString("en-IN")}) to prevent score drop.`);
  } else {
    insights.push(`Healthy utilization of ${curPct}%. Maintain below 30% for maximum bureau score appreciation.`);
  }

  if (profile.onTimePaymentPercentage < 100) {
    insights.push("Repayment history has the highest (35%) impact on CIBIL. Set up auto-debit for total amount due.");
  }

  return {
    creditUtilizationRatioPct: curPct,
    utilizationRating,
    estimatedCibilScoreRange: `${lowerBound} - ${upperBound}`,
    scoreHealthStatus: status,
    maxRecommendedCardSpendInr: Math.round(limit * 0.3),
    actionableInsights: insights,
  };
}

