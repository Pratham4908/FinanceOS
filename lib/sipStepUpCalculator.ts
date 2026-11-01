export interface SipStepUpConfig {
  initialMonthlySipInr: number; // e.g. ₹15,000
  annualStepUpPct?: number; // e.g. 10.0%
  tenureYears: number; // e.g. 20 years
  expectedCagrPct?: number; // e.g. 12.5%
}

export interface YearByYearProjection {
  yearNumber: number;
  monthlySipThisYearInr: number;
  annualInvestedThisYearInr: number;
  staticClosingCorpusInr: number;
  stepUpClosingCorpusInr: number;
}

export interface SipStepUpReport {
  initialMonthlySipInr: number;
  annualStepUpPct: number;
  tenureYears: number;
  expectedCagrPct: number;
  staticSip: {
    totalInvestedInr: number;
    finalCorpusInr: number;
    wealthGainInr: number;
  };
  stepUpSip: {
    totalInvestedInr: number;
    finalCorpusInr: number;
    wealthGainInr: number;
    endingMonthlySipInr: number;
  };
  extraWealthGeneratedInr: number;
  wealthBoostMultiplier: number;
  timeline: YearByYearProjection[];
}

/**
 * Calculates Mathematical Wealth Acceleration of an Annual Step-Up (Top-Up) SIP vs Static SIP.
 */
export function calculateSipStepUp(config: SipStepUpConfig): SipStepUpReport {
  const initialSip = Math.max(500, config.initialMonthlySipInr);
  const stepUpPct = (config.annualStepUpPct ?? 10.0) / 100;
  const tenure = Math.max(1, config.tenureYears);
  const annualCagr = (config.expectedCagrPct ?? 12.5) / 100;
  const monthlyRate = annualCagr / 12;

  let staticCorpus = 0;
  let staticInvested = 0;

  let stepUpCorpus = 0;
  let stepUpInvested = 0;
  let currentStepUpSip = initialSip;

  const timeline: YearByYearProjection[] = [];

  for (let yr = 1; yr <= tenure; yr++) {
    let annualInvestedThisYr = 0;
    for (let m = 0; m < 12; m++) {
      // Static
      staticCorpus = (staticCorpus + initialSip) * (1 + monthlyRate);
      staticInvested += initialSip;

      // Step-Up
      stepUpCorpus = (stepUpCorpus + currentStepUpSip) * (1 + monthlyRate);
      stepUpInvested += currentStepUpSip;
      annualInvestedThisYr += currentStepUpSip;
    }

    timeline.push({
      yearNumber: yr,
      monthlySipThisYearInr: currentStepUpSip,
      annualInvestedThisYearInr: annualInvestedThisYr,
      staticClosingCorpusInr: Math.round(staticCorpus),
      stepUpClosingCorpusInr: Math.round(stepUpCorpus),
    });

    // Step up monthly amount for next year
    currentStepUpSip = Math.round(currentStepUpSip * (1 + stepUpPct));
  }

  const staticFinal = Math.round(staticCorpus);
  const stepUpFinal = Math.round(stepUpCorpus);
  const extraWealth = Math.max(0, stepUpFinal - staticFinal);
  const boostMultiplier = staticFinal > 0 ? Number((stepUpFinal / staticFinal).toFixed(2)) : 1.0;

  return {
    initialMonthlySipInr: initialSip,
    annualStepUpPct: (config.annualStepUpPct ?? 10.0),
    tenureYears: tenure,
    expectedCagrPct: (config.expectedCagrPct ?? 12.5),
    staticSip: {
      totalInvestedInr: staticInvested,
      finalCorpusInr: staticFinal,
      wealthGainInr: Math.max(0, staticFinal - staticInvested),
    },
    stepUpSip: {
      totalInvestedInr: stepUpInvested,
      finalCorpusInr: stepUpFinal,
      wealthGainInr: Math.max(0, stepUpFinal - stepUpInvested),
      endingMonthlySipInr: timeline[timeline.length - 1].monthlySipThisYearInr,
    },
    extraWealthGeneratedInr: extraWealth,
    wealthBoostMultiplier: boostMultiplier,
    timeline,
  };
}

