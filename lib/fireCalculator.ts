export interface FireProfile {
  currentAge: number;
  targetRetirementAge?: number;
  currentNetWorth: number;
  monthlyExpense: number;
  monthlyInvestment: number;
  expectedAnnualReturnPct: number; // e.g. 12% in India equity mutual funds
  expectedInflationPct: number; // e.g. 6%
  safeWithdrawalRatePct: number; // typically 4% (25x annual expenses)
}

export interface FireMetrics {
  annualExpense: number;
  leanFireTarget: number; // 75% standard
  standardFireTarget: number; // 100% (25x)
  fatFireTarget: number; // 150% (30x)
  coastFireTarget: number; // invested sum needed today to hit Standard FIRE at age 60 without adding more
  currentProgressPct: number;
  fireNumber: number;
  yearsToFire: number;
  targetFireAge: number;
  targetYear: number;
  realReturnPct: number;
  isFireAchieved: boolean;
}

/**
 * Calculates FIRE targets and velocity projection.
 */
export function calculateFireMetrics(profile: FireProfile): FireMetrics {
  const annualExpense = Math.max(1, profile.monthlyExpense * 12);
  const swr = profile.safeWithdrawalRatePct > 0 ? profile.safeWithdrawalRatePct / 100 : 0.04;
  
  // Standard FIRE = 1 / SWR (e.g. 25x annual expense for 4%)
  const standardFireTarget = Math.round(annualExpense / swr);
  const leanFireTarget = Math.round(standardFireTarget * 0.75);
  const fatFireTarget = Math.round((annualExpense * 1.5) / 0.0333); // 30x at 1.5x expenses

  // Real return rate (Fisher equation approximation: r - i)
  const nominalRate = profile.expectedAnnualReturnPct / 100;
  const inflationRate = profile.expectedInflationPct / 100;
  const realReturnRate = Math.max(0.01, (1 + nominalRate) / (1 + inflationRate) - 1);

  // Coast FIRE: Amount needed today at age 60 target
  const yearsToSixty = Math.max(1, 60 - profile.currentAge);
  const coastFireTarget = Math.round(standardFireTarget / Math.pow(1 + realReturnRate, yearsToSixty));

  // Current Progress towards Standard FIRE
  const currentProgressPct = Math.min(100, Math.max(0, (profile.currentNetWorth / standardFireTarget) * 100));
  const isFireAchieved = profile.currentNetWorth >= standardFireTarget;

  // Years to FIRE simulation
  let yearsToFire = 0;
  if (!isFireAchieved) {
    let balance = profile.currentNetWorth;
    const annualSavings = profile.monthlyInvestment * 12;

    if (annualSavings <= 0 && realReturnRate <= 0) {
      yearsToFire = 99; // unattainable without contributions or growth
    } else {
      while (balance < standardFireTarget && yearsToFire < 70) {
        balance = balance * (1 + realReturnRate) + annualSavings;
        yearsToFire++;
      }
    }
  }

  const currentYear = new Date().getFullYear();
  const targetFireAge = profile.currentAge + yearsToFire;
  const targetYear = currentYear + yearsToFire;

  return {
    annualExpense,
    leanFireTarget,
    standardFireTarget,
    fatFireTarget,
    coastFireTarget,
    currentProgressPct: Number(currentProgressPct.toFixed(1)),
    fireNumber: standardFireTarget,
    yearsToFire,
    targetFireAge,
    targetYear,
    realReturnPct: Number((realReturnRate * 100).toFixed(1)),
    isFireAchieved,
  };
}

/**
 * Formats INR currency concisely (e.g. 1.25 Cr, 45 L, 50k)
 */
export function formatFireCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)} L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}k`;
  }
  return `₹${Math.round(amount)}`;
}

