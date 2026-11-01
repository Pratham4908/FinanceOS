export interface AlphaDrainInput {
  monthlySipAmountInr: number; // e.g. ₹20,000
  horizonYears: number; // e.g. 20 years
  benchmarkGrossReturnPct?: number; // e.g. 12.0% p.a.
  indexFundExpenseRatioPct?: number; // e.g. 0.15% (Net return = 11.85%)
  activeLargeCapExpenseRatioPct?: number; // e.g. 1.75% (Net return = 10.25%)
}

export interface AlphaDrainReport {
  monthlySipAmountInr: number;
  horizonYears: number;
  totalInvestedCapitalInr: number;
  indexFundMaturityInr: number;
  activeFundMaturityInr: number;
  wealthLostToExpenseDrainInr: number; // Difference in final corpus
  percentageWealthErodedPct: number;
  activeUnderperformanceHistoricalPct: number; // 86% based on SPIVA India
  takeawayAdvice: string;
}

export const SPIVA_LARGE_CAP_UNDERPERFORMANCE_PCT = 86; // 86% of Indian large cap funds underperformed Nifty 50 TRI over 10 years

/**
 * Calculates long-term wealth erosion caused by high active fund expense ratios vs low-cost index funds.
 */
export function calculateAlphaDrain(input: AlphaDrainInput): AlphaDrainReport {
  const sip = Math.max(500, input.monthlySipAmountInr);
  const years = Math.max(1, input.horizonYears);
  const totalMonths = years * 12;
  const totalInvested = sip * totalMonths;

  const grossReturn = input.benchmarkGrossReturnPct ?? 12.0;
  const indexTer = input.indexFundExpenseRatioPct ?? 0.15;
  const activeTer = input.activeLargeCapExpenseRatioPct ?? 1.75;

  const netIndexReturn = (grossReturn - indexTer) / 100;
  const netActiveReturn = (grossReturn - activeTer) / 100;

  const monthlyIndexRate = Math.pow(1 + netIndexReturn, 1 / 12) - 1;
  const monthlyActiveRate = Math.pow(1 + netActiveReturn, 1 / 12) - 1;

  // SIP Future Value formula: FV = P * [((1 + r)^n - 1) / r] * (1 + r)
  const indexMaturity = Math.round(
    sip * (((Math.pow(1 + monthlyIndexRate, totalMonths) - 1) / monthlyIndexRate) * (1 + monthlyIndexRate))
  );

  const activeMaturity = Math.round(
    sip * (((Math.pow(1 + monthlyActiveRate, totalMonths) - 1) / monthlyActiveRate) * (1 + monthlyActiveRate))
  );

  const wealthLost = Math.max(0, indexMaturity - activeMaturity);
  const percentageEroded = Number(((wealthLost / indexMaturity) * 100).toFixed(1));

  return {
    monthlySipAmountInr: sip,
    horizonYears: years,
    totalInvestedCapitalInr: totalInvested,
    indexFundMaturityInr: indexMaturity,
    activeFundMaturityInr: activeMaturity,
    wealthLostToExpenseDrainInr: wealthLost,
    percentageWealthErodedPct: percentageEroded,
    activeUnderperformanceHistoricalPct: SPIVA_LARGE_CAP_UNDERPERFORMANCE_PCT,
    takeawayAdvice: `High active expense fees erode ₹${wealthLost.toLocaleString('en-IN')} (${percentageEroded}%) of your total potential corpus over ${years} years. Per SPIVA India, 86% of large-cap managers fail to beat Nifty 50 after fees.`,
  };
}

