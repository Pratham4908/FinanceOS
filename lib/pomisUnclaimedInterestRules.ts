/**
 * Feature 252: Post Office Monthly Income Scheme (POMIS) Default Payout Unclaimed Interest Rule
 * Reference: National Savings (Monthly Income Account) Scheme 2019, Rule 5(2).
 */

export interface PomisUnclaimedInput {
  principalDepositAmount: number; // e.g. ₹9,00,000
  annualInterestRatePercent?: number; // 7.4% p.a.
  monthsInterestLeftUnclaimed: number; // e.g. 24 months
  posaAlternativeRatePercent?: number; // 4.0% p.a.
  rdAlternativeRatePercent?: number; // 6.7% p.a.
}

export interface PomisUnclaimedResult {
  monthlyInterestPayable: number;
  totalUnclaimedInterestAccumulated: number;
  interestEarnedInsidePomisOnUnclaimedSum: number; // ₹0 under Rule 5(2)
  forfeitedYieldInPosaSavings: number; // Opportunity cost vs POSA
  forfeitedYieldInRdCompounding: number; // Opportunity cost vs RD SIP
  optimalActionNotice: string;
}

export function evaluatePomisUnclaimedInterest(input: PomisUnclaimedInput): PomisUnclaimedResult {
  const {
    principalDepositAmount,
    annualInterestRatePercent = 7.4,
    monthsInterestLeftUnclaimed,
    posaAlternativeRatePercent = 4.0,
    rdAlternativeRatePercent = 6.7,
  } = input;

  // Monthly payout = (Principal * Rate) / 1200
  const monthlyPayout = Math.round(
    (principalDepositAmount * annualInterestRatePercent) / 1200
  );
  const totalUnclaimedSum = monthlyPayout * monthsInterestLeftUnclaimed;

  // Opportunity cost 1: POSA simple interest on cumulative monthly inflows
  // Avg time invested = months / 2
  const posaLoss = Math.round(
    totalUnclaimedSum * (posaAlternativeRatePercent / 100) * (monthsInterestLeftUnclaimed / 24)
  );

  // Opportunity cost 2: RD quarterly compounding
  const quarterlyRate = rdAlternativeRatePercent / 400;
  let rdCorpus = 0;
  for (let m = 1; m <= monthsInterestLeftUnclaimed; m++) {
    const quarters = (monthsInterestLeftUnclaimed - m) / 3;
    rdCorpus += monthlyPayout * Math.pow(1 + quarterlyRate, quarters);
  }
  const rdLoss = Math.round(Math.max(0, rdCorpus - totalUnclaimedSum));

  return {
    monthlyInterestPayable: monthlyPayout,
    totalUnclaimedInterestAccumulated: totalUnclaimedSum,
    interestEarnedInsidePomisOnUnclaimedSum: 0, // Zero interest!
    forfeitedYieldInPosaSavings: posaLoss,
    forfeitedYieldInRdCompounding: rdLoss,
    optimalActionNotice: `YIELD DRAG ALERT (Rule 5(2)): ₹${totalUnclaimedSum.toLocaleString()} unclaimed POMIS interest earns ZERO interest inside the account. By enabling Auto-Credit mandate to a Post Office RD or Savings account, you instantly unlock +₹${rdLoss.toLocaleString()} extra compounding wealth!`,
  };
}

