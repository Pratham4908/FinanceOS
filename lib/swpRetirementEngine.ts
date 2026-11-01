export interface SwpPlanInput {
  initialCorpusInr: number; // e.g. ₹1,00,00,000 (1 Crore)
  monthlyWithdrawalInr: number; // e.g. ₹60,000 / month
  expectedAnnualReturnPct: number; // e.g. 10.0% for balanced/equity MF vs 7.0% FD
  tenureYears: number; // e.g. 15 years
  taxSlabRatePct?: number; // 30% slab (+ cess)
}

export interface SwpRetirementReport {
  initialCorpusInr: number;
  totalWithdrawnInr: number;
  finalRemainingCorpusInr: number;
  totalEstimatedTaxPaidInr: number; // under SWP capital gains rules (only gain part taxed at 12.5% with ₹1.25L exemption)
  fdEquivalentTaxPaidInr: number; // 30% tax on 100% of FD interest payout
  netTaxSavedViaSwpInr: number;
  isCorpusSustainable: boolean;
  yearlyDepletionTimeline: {
    year: number;
    startCorpusInr: number;
    withdrawalInr: number;
    growthInr: number;
    endCorpusInr: number;
  }[];
}

/**
 * Calculates Mutual Fund Systematic Withdrawal Plan (SWP) Tax-Efficiency vs Bank FD Annuity.
 */
export function calculateSwpRetirementPlan(input: SwpPlanInput): SwpRetirementReport {
  const corpus = Math.max(100000, input.initialCorpusInr);
  const monthlyWithdrawal = Math.max(1000, input.monthlyWithdrawalInr);
  const annualReturnRate = (input.expectedAnnualReturnPct || 10) / 100;
  const tenureYears = Math.min(30, Math.max(1, input.tenureYears));
  const slabRate = (input.taxSlabRatePct ?? 30) / 100 * 1.04;

  let currentCorpus = corpus;
  let totalWithdrawn = 0;
  let totalSwpTax = 0;
  let totalFdInterestTax = 0;

  const yearlyDepletionTimeline: SwpRetirementReport["yearlyDepletionTimeline"] = [];

  for (let yr = 1; yr <= tenureYears; yr++) {
    const startBal = currentCorpus;
    const annualWithdrawal = monthlyWithdrawal * 12;
    totalWithdrawn += annualWithdrawal;

    // In FD comparison: FD generates 7% interest which is paid out and fully taxed at slab
    const fdInterest = corpus * 0.07;
    totalFdInterestTax += Math.round(fdInterest * slabRate);

    // In SWP: monthly compounding / growth
    // Monthly withdrawal happens throughout the year
    const growth = Math.round(startBal * annualReturnRate);
    currentCorpus = Math.max(0, startBal + growth - annualWithdrawal);

    // Approximate SWP Capital Gains taxation:
    // Gain ratio increases as years progress: (Growth / Corpus)
    const gainRatio = Math.min(0.65, (yr * annualReturnRate) / (1 + yr * annualReturnRate));
    const annualRealizedGains = annualWithdrawal * gainRatio;
    const taxableSwpGains = Math.max(0, annualRealizedGains - 125000);
    const swpTax = Math.round(taxableSwpGains * 0.125);
    totalSwpTax += swpTax;

    yearlyDepletionTimeline.push({
      year: yr,
      startCorpusInr: Math.round(startBal),
      withdrawalInr: annualWithdrawal,
      growthInr: growth,
      endCorpusInr: Math.round(currentCorpus),
    });
  }

  const taxSaved = Math.max(0, totalFdInterestTax - totalSwpTax);

  return {
    initialCorpusInr: corpus,
    totalWithdrawnInr: totalWithdrawn,
    finalRemainingCorpusInr: Math.round(currentCorpus),
    totalEstimatedTaxPaidInr: totalSwpTax,
    fdEquivalentTaxPaidInr: totalFdInterestTax,
    netTaxSavedViaSwpInr: taxSaved,
    isCorpusSustainable: currentCorpus > 0,
    yearlyDepletionTimeline,
  };
}

