/**
 * Feature 232: Post Office Monthly Income Scheme (POMIS) to Recurring Deposit (RD) Automatic SIP Yield Compounding Engine
 * Reference: National Savings (Monthly Income Account) Scheme 2019 & National Savings (Recurring Deposit) Scheme 2019.
 */

export interface PomisToRdInput {
  pomisPrincipalDeposit: number; // e.g. ₹9,00,000 (single) or ₹15,00,000 (joint)
  pomisAnnualInterestRatePercent?: number; // 7.4% p.a.
  rdAnnualInterestRatePercent?: number; // 6.7% p.a. compounded quarterly
  tenureYears?: number; // 5 years standard statutory lock-in
}

export interface PomisToRdResult {
  monthlyPomisPayout: number;
  totalPomisInterestGenerated5Yrs: number;
  rdMaturityCorpusAccumulated: number;
  rdInterestBonusGenerated: number;
  finalTotalCorpusAt5Yrs: number; // POMIS principal + RD maturity corpus
  totalProfitOverOriginalDeposit: number;
  effectiveCompoundedAnnualReturnPercent: number; // CAGR equivalent
  comparisonVsIdleBankInterestGain: number; // Compared to 2.7% idle savings bank
  strategicAdvisory: string;
}

export function calculatePomisToRdCompounding(input: PomisToRdInput): PomisToRdResult {
  const {
    pomisPrincipalDeposit,
    pomisAnnualInterestRatePercent = 7.4,
    rdAnnualInterestRatePercent = 6.7,
    tenureYears = 5,
  } = input;

  const totalMonths = tenureYears * 12; // 60 months

  // Monthly POMIS payout: (Principal * Rate) / 1200
  const monthlyPayout = Math.round(
    (pomisPrincipalDeposit * pomisAnnualInterestRatePercent) / 1200
  );

  const rawPomisTotal = monthlyPayout * totalMonths;

  // Post Office RD Compounding Formula:
  // Post office RD compounds quarterly.
  // Standard India Post RD quarterly compounding formula for monthly deposits P over n quarters:
  // Quarterly rate i = R / 400
  // Each monthly deposit earns interest compounded quarterly based on completed quarters
  const quarterlyRate = rdAnnualInterestRatePercent / 400;
  let rdCorpus = 0;

  for (let month = 1; month <= totalMonths; month++) {
    const monthsRemaining = totalMonths - month;
    const quartersRemaining = monthsRemaining / 3;
    const compoundFactor = Math.pow(1 + quarterlyRate, quartersRemaining);
    rdCorpus += monthlyPayout * compoundFactor;
  }

  const roundedRdCorpus = Math.round(rdCorpus);
  const rdInterestBonus = roundedRdCorpus - rawPomisTotal;
  const finalCorpus = pomisPrincipalDeposit + roundedRdCorpus;
  const totalProfit = finalCorpus - pomisPrincipalDeposit;

  // Compounded Annual Growth Rate (CAGR): (Final / Principal)^(1/5) - 1
  const cagr = Number(
    ((Math.pow(finalCorpus / pomisPrincipalDeposit, 1 / tenureYears) - 1) * 100).toFixed(2)
  );

  // Compare to idle bank savings rate (approx 2.7% simple)
  const idleBankEarnings = Math.round(rawPomisTotal * 0.027 * (tenureYears / 2));
  const advantageVsIdle = Math.max(0, rdInterestBonus - idleBankEarnings);

  return {
    monthlyPomisPayout: monthlyPayout,
    totalPomisInterestGenerated5Yrs: rawPomisTotal,
    rdMaturityCorpusAccumulated: roundedRdCorpus,
    rdInterestBonusGenerated: rdInterestBonus,
    finalTotalCorpusAt5Yrs: finalCorpus,
    totalProfitOverOriginalDeposit: totalProfit,
    effectiveCompoundedAnnualReturnPercent: cagr,
    comparisonVsIdleBankInterestGain: advantageVsIdle,
    strategicAdvisory: `POMIS-to-RD Auto-SIP Strategy: Monthly payout of ₹${monthlyPayout.toLocaleString()} from ₹${pomisPrincipalDeposit.toLocaleString()} POMIS is auto-swept into a 5-Year 6.7% quarterly compounded RD. Generates an additional ₹${rdInterestBonus.toLocaleString()} in compounded interest bonus, boosting effective 5-year CAGR to ${cagr}% p.a. with 100% sovereign capital safety!`,
  };
}

