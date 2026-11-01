export interface TripleComparisonConfig {
  annualDepositInr: number; // e.g. ₹1,50,000 / yr (statutory 80C cap for SSY & PPF)
  depositYears?: number; // 15 years
  totalTenureYears?: number; // 21 years (SSY maturity)
  ssyRatePct?: number; // 8.2%
  ppfRatePct?: number; // 7.1%
  equityMfCagrPct?: number; // 12.5%
}

export interface TripleComparisonReport {
  annualDepositInr: number;
  totalInvestedInr: number;
  ssyCorpusInr: number; // 8.2% sovereign EEE
  ppfCorpusInr: number; // 7.1% sovereign EEE
  equityMfGrossCorpusInr: number; // 12.5%
  equityMfPostTaxCorpusInr: number; // after 12.5% LTCG on gains > 1.25L
  equityVsSsyGainInr: number;
  ssyVsPpfGainInr: number;
  verdict: string;
}

/**
 * 3-Way Wealth Compounding Matrix: SSY (8.2%) vs PPF (7.1%) vs Equity Index (12.5%).
 */
export function compareCenturyTripleWealth(
  config: TripleComparisonConfig
): TripleComparisonReport {
  const annual = Math.max(1000, config.annualDepositInr);
  const depYears = config.depositYears ?? 15;
  const totalYears = config.totalTenureYears ?? 21;

  const ssyRate = (config.ssyRatePct ?? 8.2) / 100;
  const ppfRate = (config.ppfRatePct ?? 7.1) / 100;
  const mfCagr = (config.equityMfCagrPct ?? 12.5) / 100;

  // 1. SSY: 15 years deposits, compounds for 21 years
  let ssyBal = 0;
  for (let y = 1; y <= totalYears; y++) {
    const dep = y <= depYears ? annual : 0;
    ssyBal = (ssyBal + dep) * (1 + ssyRate);
  }
  const ssyTotal = Math.round(ssyBal);

  // 2. PPF: 15 years deposits, extended by 5-year block to 20/21 years
  let ppfBal = 0;
  for (let y = 1; y <= totalYears; y++) {
    const dep = y <= depYears ? annual : 0;
    ppfBal = (ppfBal + dep) * (1 + ppfRate);
  }
  const ppfTotal = Math.round(ppfBal);

  // 3. Equity MF: 15 years deposits, compounds for 21 years
  let mfBal = 0;
  for (let y = 1; y <= totalYears; y++) {
    const dep = y <= depYears ? annual : 0;
    mfBal = (mfBal + dep) * (1 + mfCagr);
  }
  const totalInvested = annual * depYears;
  const mfGross = Math.round(mfBal);
  const mfGains = mfGross - totalInvested;
  const taxableMfGains = Math.max(0, mfGains - 125000);
  const ltcgTax = Math.round(taxableMfGains * 0.125);
  const mfNet = mfGross - ltcgTax;

  return {
    annualDepositInr: annual,
    totalInvestedInr: totalInvested,
    ssyCorpusInr: ssyTotal,
    ppfCorpusInr: ppfTotal,
    equityMfGrossCorpusInr: mfGross,
    equityMfPostTaxCorpusInr: mfNet,
    equityVsSsyGainInr: mfNet - ssyTotal,
    ssyVsPpfGainInr: ssyTotal - ppfTotal,
    verdict: `SSY beats PPF by ₹${((ssyTotal - ppfTotal) / 100000).toFixed(1)} Lakhs guaranteed, while Equity Index generates ₹${((mfNet - ssyTotal) / 100000).toFixed(1)} Lakhs additional post-tax wealth.`,
  };
}

