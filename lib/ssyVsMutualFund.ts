export interface ChildGoalConfig {
  annualInvestmentInr: number; // e.g. ₹1,50,000 / yr
  investmentYears: number; // 15 years
  maturityYears: number; // 21 years
  ssyRatePct?: number; // 8.2%
  equityMfCagrPct?: number; // 12.5%
}

export interface SsyVsMfReport {
  annualDepositInr: number;
  totalInvestedInr: number;
  ssyCorpusInr: number;
  equityMfCorpusInr: number;
  hybrid7030CorpusInr: number;
  equityOutperformanceInr: number;
  equityOutperformanceMultiplier: number;
  recommendation: string;
}

/**
 * Compares 21-Year Child Wealth Growth: 100% SSY vs 100% Equity MF vs 70:30 Hybrid Shield.
 */
export function compareSsyVsMutualFund(config: ChildGoalConfig): SsyVsMfReport {
  const annual = Math.max(1000, config.annualInvestmentInr);
  const depositYrs = Math.min(15, Math.max(1, config.investmentYears));
  const totalYrs = Math.max(depositYrs, config.maturityYears || 21);

  const ssyRate = (config.ssyRatePct || 8.2) / 100;
  const mfCagr = (config.equityMfCagrPct || 12.5) / 100;

  // 1. SSY Compounding (15 yrs deposit, continues compounding to yr 21)
  let ssyBal = 0;
  for (let y = 1; y <= totalYrs; y++) {
    const dep = y <= depositYrs ? annual : 0;
    ssyBal = (ssyBal + dep) * (1 + ssyRate);
  }
  const ssyTotal = Math.round(ssyBal);

  // 2. Equity MF Compounding (12.5% CAGR)
  // After year 21, LTCG tax of 12.5% applies on gains above ₹1.25 Lakhs
  let mfBal = 0;
  for (let y = 1; y <= totalYrs; y++) {
    const dep = y <= depositYrs ? annual : 0;
    mfBal = (mfBal + dep) * (1 + mfCagr);
  }
  const totalInvested = annual * depositYrs;
  const grossMfGains = mfBal - totalInvested;
  const taxableMfGains = Math.max(0, grossMfGains - 125000);
  const ltcgTax = Math.round(taxableMfGains * 0.125);
  const mfNetTotal = Math.round(mfBal - ltcgTax);

  // 3. Hybrid 70:30 (70% Equity MF + 30% SSY)
  const hybridTotal = Math.round(mfNetTotal * 0.70 + ssyTotal * 0.30);

  const diff = Math.max(0, mfNetTotal - ssyTotal);
  const multiplier = Number((mfNetTotal / ssyTotal).toFixed(2));

  return {
    annualDepositInr: annual,
    totalInvestedInr: totalInvested,
    ssyCorpusInr: ssyTotal,
    equityMfCorpusInr: mfNetTotal,
    hybrid7030CorpusInr: hybridTotal,
    equityOutperformanceInr: diff,
    equityOutperformanceMultiplier: multiplier,
    recommendation: `70:30 Hybrid Strategy delivers ₹${hybridTotal.toLocaleString("en-IN")}: Combines ₹${(ssyTotal * 0.3).toLocaleString("en-IN")} 100% sovereign certainty with equity compounding.`,
  };
}

