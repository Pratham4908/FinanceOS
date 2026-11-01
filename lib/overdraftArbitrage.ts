export interface OverdraftScenarioConfig {
  collateralFdValueInr: number; // e.g. ₹10,00,000
  collateralFdRatePct: number; // e.g. 7.1%
  borrowAmountNeededInr: number; // e.g. ₹2,00,000
  durationDays: number; // e.g. 45 days
  prematurePenaltyPct?: number; // usually 1.0% interest reduction on whole FD
}

export interface OverdraftReport {
  collateralFdValueInr: number;
  maxOverdraftSanctionLimitInr: number; // 90% of FD
  borrowAmountInr: number;
  durationDays: number;
  odInterestRatePct: number; // FD rate + 1.0%
  odGrossInterestPaidInr: number; // interest charged on borrowed amount for N days
  fdInterestEarnedDuringPeriodInr: number; // FD continues compounding
  netOverdraftEffectiveCostInr: number; // gross OD interest - (interest on borrowed sum portion)
  breakFdCostInr: {
    interestPenaltyLostOnFullDeposit: number;
    description: string;
  };
  netArbitrageSavingsInr: number;
  recommendedAction: string;
}

export function calculateOverdraftVsBreakFd(
  config: OverdraftScenarioConfig
): OverdraftReport {
  const fdValue = Math.max(10000, config.collateralFdValueInr);
  const maxLimit = Math.round(fdValue * 0.9);
  const borrowAmt = Math.min(maxLimit, Math.max(1000, config.borrowAmountNeededInr));
  const days = Math.max(1, config.durationDays);

  const fdRate = config.collateralFdRatePct || 7.1;
  const odRate = fdRate + 1.0;
  const penaltyRate = config.prematurePenaltyPct || 1.0;

  // Option A: Take Overdraft
  // Interest charged strictly on daily basis: (P * R * T) / 365
  const odGrossInterest = Math.round((borrowAmt * (odRate / 100) * days) / 365);

  // The borrowed portion of FD earns:
  const fdEarnedOnBorrowedPortion = Math.round((borrowAmt * (fdRate / 100) * days) / 365);
  // Net cost of OD = (OD interest) - (FD interest earned on that portion) = 1.0% spread
  const netOdCost = Math.max(0, odGrossInterest - fdEarnedOnBorrowedPortion);

  // Option B: Prematurely Break Entire FD
  // Bank slashes interest rate by 1% across the entire FD for the whole year
  // Plus pre-closure administration fee
  const penaltyLostOnFullFd = Math.round(fdValue * (penaltyRate / 100));

  const netSavings = Math.max(0, penaltyLostOnFullFd - netOdCost);

  return {
    collateralFdValueInr: fdValue,
    maxOverdraftSanctionLimitInr: maxLimit,
    borrowAmountInr: borrowAmt,
    durationDays: days,
    odInterestRatePct: odRate,
    odGrossInterestPaidInr: odGrossInterest,
    fdInterestEarnedDuringPeriodInr: fdEarnedOnBorrowedPortion,
    netOverdraftEffectiveCostInr: netOdCost,
    breakFdCostInr: {
      interestPenaltyLostOnFullDeposit: penaltyLostOnFullFd,
      description: `1.0% interest clawback penalization across full ₹${(fdValue / 100000).toFixed(1)}L deposit`,
    },
    netArbitrageSavingsInr: netSavings,
    recommendedAction:
      netSavings > 0
        ? `🔥 DO NOT BREAK FD: An Overdraft at ${odRate}% saves ₹${netSavings.toLocaleString("en-IN")} because interest is charged only for ${days} days at a net 1% spread.`
        : "Overdraft and FD closure have comparable cost.",
  };
}

