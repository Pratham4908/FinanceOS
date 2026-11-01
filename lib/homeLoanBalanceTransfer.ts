export interface BalanceTransferConfig {
  outstandingPrincipalInr: number; // e.g. ₹50,00,000
  currentInterestRatePct: number; // e.g. 9.25%
  remainingTenureMonths: number; // e.g. 240 months (20 yrs)
  newOfferedRatePct: number; // e.g. 8.40%
  newBankProcessingFeeInr?: number; // e.g. ₹10,000
  modtStampDutyAndLegalFeeInr?: number; // e.g. ₹15,000
}

export interface BalanceTransferReport {
  outstandingPrincipalInr: number;
  currentEmiInr: number;
  currentTotalInterestPayableInr: number;
  newEmiInr: number;
  monthlyEmiSavingsInr: number;
  totalSwitchingChargesInr: number; // processing fee + MODT + legal
  scenarioA_LowerEmi: {
    newTotalInterestPayableInr: number;
    grossInterestSavedInr: number;
    netSavingsAfterSwitchingFeesInr: number;
    paybackPeriodMonths: number;
  };
  scenarioB_TenureReductionKeepingEmiSame: {
    reducedTenureMonths: number;
    tenureShortenedMonths: number;
    tenureShortenedYears: number;
    totalInterestSavedInr: number;
    netSavingsAfterSwitchingFeesInr: number;
  };
  verdict: string;
}

/**
 * Calculates Home Loan Balance Transfer Savings, Switching Fees & Tenure Shortening.
 */
export function calculateBalanceTransfer(config: BalanceTransferConfig): BalanceTransferReport {
  const principal = Math.max(100000, config.outstandingPrincipalInr);
  const currentRate = config.currentInterestRatePct / 100 / 12;
  const newRate = config.newOfferedRatePct / 100 / 12;
  const n = Math.max(12, config.remainingTenureMonths);

  // Current EMI = P * r * (1+r)^n / ((1+r)^n - 1)
  const currentEmi = Math.round(
    (principal * currentRate * Math.pow(1 + currentRate, n)) / (Math.pow(1 + currentRate, n) - 1)
  );
  const currentTotalInterest = currentEmi * n - principal;

  // Scenario A: Same tenure, lower interest rate
  const newEmi = Math.round(
    (principal * newRate * Math.pow(1 + newRate, n)) / (Math.pow(1 + newRate, n) - 1)
  );
  const monthlySavings = Math.max(0, currentEmi - newEmi);
  const newTotalInterest = newEmi * n - principal;
  const grossInterestSaved = Math.max(0, currentTotalInterest - newTotalInterest);

  const switchingFees =
    (config.newBankProcessingFeeInr ?? 10000) + (config.modtStampDutyAndLegalFeeInr ?? 15000);
  const netSavingsA = Math.max(0, grossInterestSaved - switchingFees);
  const paybackMonths = monthlySavings > 0 ? Number((switchingFees / monthlySavings).toFixed(1)) : 999;

  // Scenario B: Keep EMI same as currentEmi, find reduced tenure n_new
  // currentEmi = P * r_new * (1+r_new)^m / ((1+r_new)^m - 1)
  // Solving for m: m = -ln(1 - (P * r_new / currentEmi)) / ln(1 + r_new)
  let reducedMonths = n;
  let totalInterestB = newTotalInterest;
  const ratio = (principal * newRate) / currentEmi;
  if (ratio < 1) {
    reducedMonths = Math.round(-Math.log(1 - ratio) / Math.log(1 + newRate));
    totalInterestB = currentEmi * reducedMonths - principal;
  }
  const tenureShortened = Math.max(0, n - reducedMonths);
  const interestSavedB = Math.max(0, currentTotalInterest - totalInterestB);
  const netSavingsB = Math.max(0, interestSavedB - switchingFees);

  const verdict =
    netSavingsB > 50000
      ? `🚀 HIGHLY RECOMMENDED: Transferring saves ₹${netSavingsB.toLocaleString("en-IN")} and cuts your loan by ${(tenureShortened / 12).toFixed(1)} years!`
      : "Transfer savings are marginal compared to switching friction.";

  return {
    outstandingPrincipalInr: principal,
    currentEmiInr: currentEmi,
    currentTotalInterestPayableInr: currentTotalInterest,
    newEmiInr: newEmi,
    monthlyEmiSavingsInr: monthlySavings,
    totalSwitchingChargesInr: switchingFees,
    scenarioA_LowerEmi: {
      newTotalInterestPayableInr: newTotalInterest,
      grossInterestSavedInr: grossInterestSaved,
      netSavingsAfterSwitchingFeesInr: netSavingsA,
      paybackPeriodMonths: paybackMonths,
    },
    scenarioB_TenureReductionKeepingEmiSame: {
      reducedTenureMonths: reducedMonths,
      tenureShortenedMonths: tenureShortened,
      tenureShortenedYears: Number((tenureShortened / 12).toFixed(1)),
      totalInterestSavedInr: interestSavedB,
      netSavingsAfterSwitchingFeesInr: netSavingsB,
    },
    verdict,
  };
}

