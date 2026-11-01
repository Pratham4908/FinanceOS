export interface FdRung {
  id: string;
  name: string;
  principal: number;
  tenureMonths: number;
  annualInterestRatePct: number;
  maturityDate: string; // ISO
  maturityAmount: number;
  totalInterestEarned: number;
}

export interface FdLadderReport {
  totalPrincipal: number;
  totalMaturityAmount: number;
  totalInterestEarned: number;
  blendedApyPct: number;
  nextMaturityDate: string;
  nextMaturityAmount: number;
  rungs: FdRung[];
}

/**
 * Generates an optimized 4-tier or 5-tier FD ladder.
 * Standard formula for quarterly compounded FD:
 * A = P * (1 + r/4)^(4 * t)
 */
export function generateFdLadder(
  totalSum = 500000,
  isSeniorCitizen = false
): FdLadderReport {
  const principal = Math.max(10000, totalSum);
  const rateBonus = isSeniorCitizen ? 0.5 : 0.0;

  // 4 Rungs: 6M (6.5%), 12M (7.1%), 24M (7.3%), 36M (7.5%)
  const templates = [
    { name: "Tier 1 (Liquidity)", months: 6, baseRate: 6.5 },
    { name: "Tier 2 (Core)", months: 12, baseRate: 7.1 },
    { name: "Tier 3 (Growth)", months: 24, baseRate: 7.3 },
    { name: "Tier 4 (Yield Lock)", months: 36, baseRate: 7.5 },
  ];

  const perRungPrincipal = Math.round(principal / templates.length);
  const now = new Date();
  const rungs: FdRung[] = [];
  let totalInterest = 0;
  let totalMaturity = 0;

  for (let i = 0; i < templates.length; i++) {
    const t = templates[i];
    const rate = (t.baseRate + rateBonus) / 100;
    const years = t.months / 12;

    // Quarterly compounding: 4 times a year
    const maturity = Math.round(perRungPrincipal * Math.pow(1 + rate / 4, 4 * years));
    const interest = maturity - perRungPrincipal;

    const maturityDate = new Date(now.getFullYear(), now.getMonth() + t.months, now.getDate());

    totalInterest += interest;
    totalMaturity += maturity;

    rungs.push({
      id: `fd-rung-${i + 1}`,
      name: t.name,
      principal: perRungPrincipal,
      tenureMonths: t.months,
      annualInterestRatePct: Number((t.baseRate + rateBonus).toFixed(2)),
      maturityDate: maturityDate.toISOString().split("T")[0],
      maturityAmount: maturity,
      totalInterestEarned: interest,
    });
  }

  const blendedApyPct = Number(
    (
      rungs.reduce((acc, r) => acc + r.annualInterestRatePct, 0) / rungs.length
    ).toFixed(2)
  );

  return {
    totalPrincipal: perRungPrincipal * templates.length,
    totalMaturityAmount: totalMaturity,
    totalInterestEarned: totalInterest,
    blendedApyPct,
    nextMaturityDate: rungs[0].maturityDate,
    nextMaturityAmount: rungs[0].maturityAmount,
    rungs,
  };
}

