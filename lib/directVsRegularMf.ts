export interface MfPlanConfig {
  monthlySipInr?: number; // e.g. ₹20,000/mo
  initialLumpSumInr?: number; // e.g. ₹5,00,000
  tenureYears?: number; // default 20 years
  underlyingGrossReturnCagrPct?: number; // e.g. 13.0%
  regularPlanExpenseRatioPct?: number; // e.g. 1.75%
  directPlanExpenseRatioPct?: number; // e.g. 0.75% (1.0% commission difference)
}

export interface DirectVsRegularReport {
  monthlySipInr: number;
  initialLumpSumInr: number;
  tenureYears: number;
  directPlanCorpusInr: number;
  regularPlanCorpusInr: number;
  distributorCommissionWealthLostInr: number; // directCorpus - regularCorpus
  wealthLostPercentage: number;
  directPlanCagrNetPct: number;
  regularPlanCagrNetPct: number;
  recommendation: string;
}

/**
 * Calculates Mutual Fund Direct Plan vs Regular Plan 25-Year Compounding Wealth Divergence.
 */
export function calculateDirectVsRegularMf(config: MfPlanConfig): DirectVsRegularReport {
  const sip = Math.max(0, config.monthlySipInr || 0);
  const lump = Math.max(0, config.initialLumpSumInr || 0);
  const tenure = Math.max(1, config.tenureYears || 20);
  const grossReturn = (config.underlyingGrossReturnCagrPct || 13.0) / 100;

  const regExpense = (config.regularPlanExpenseRatioPct || 1.75) / 100;
  const dirExpense = (config.directPlanExpenseRatioPct || 0.75) / 100;

  const netReturnDirect = grossReturn - dirExpense;
  const netReturnRegular = grossReturn - regExpense;

  const totalMonths = tenure * 12;
  const rDirMonthly = netReturnDirect / 12;
  const rRegMonthly = netReturnRegular / 12;

  // Lump sum FV
  const lumpFvDirect = lump * Math.pow(1 + netReturnDirect, tenure);
  const lumpFvRegular = lump * Math.pow(1 + netReturnRegular, tenure);

  // SIP FV = P * [((1 + r)^n - 1) / r] * (1 + r)
  let sipFvDirect = 0;
  let sipFvRegular = 0;
  if (sip > 0) {
    sipFvDirect = sip * (((Math.pow(1 + rDirMonthly, totalMonths) - 1) / rDirMonthly) * (1 + rDirMonthly));
    sipFvRegular = sip * (((Math.pow(1 + rRegMonthly, totalMonths) - 1) / rRegMonthly) * (1 + rRegMonthly));
  }

  const totalDirect = Math.round(lumpFvDirect + sipFvDirect);
  const totalRegular = Math.round(lumpFvRegular + sipFvRegular);
  const wealthLost = Math.max(0, totalDirect - totalRegular);
  const lostPct = totalDirect > 0 ? Number(((wealthLost / totalDirect) * 100).toFixed(1)) : 0;

  return {
    monthlySipInr: sip,
    initialLumpSumInr: lump,
    tenureYears: tenure,
    directPlanCorpusInr: totalDirect,
    regularPlanCorpusInr: totalRegular,
    distributorCommissionWealthLostInr: wealthLost,
    wealthLostPercentage: lostPct,
    directPlanCagrNetPct: Number((netReturnDirect * 100).toFixed(2)),
    regularPlanCagrNetPct: Number((netReturnRegular * 100).toFixed(2)),
    recommendation: `Switch to Direct Mutual Funds immediately: You recover ₹${wealthLost.toLocaleString("en-IN")} (${lostPct}% of your wealth) that would otherwise go to middleman commissions.`,
  };
}

