export interface HealthNcbInput {
  baseSumInsuredInr: number; // e.g. ₹10,00,000
  claimFreeYearsConsecutive: number; // e.g. 4 years
  annualNcbIncrementPct?: number; // e.g. 20% per claim-free year
  maxNcbCapPct?: number; // e.g. 100% or 200%
  potentialClaimAmountInr: number; // e.g. ₹12,000
  ncbPenaltyPerClaimPct?: number; // e.g. 20% or 50% reduction in NCB upon claim
}

export interface HealthNcbReport {
  baseSumInsuredInr: number;
  currentAccumulatedNcbInr: number;
  totalCurrentCoverInr: number; // Base + NCB
  ncbLostIfClaimFiledInr: number;
  projectedCoverAfterClaimInr: number;
  potentialClaimAmountInr: number;
  netFinancialLossIfClaimedInr: number; // NCB Value lost - Claim payout
  claimDecisionVerdict: 'PAY_OUT_OF_POCKET_PROTECT_NCB' | 'FILE_INSURANCE_CLAIM';
  irdaiPortabilityRight: string;
  strategicAdvisory: string;
}

export const DEFAULT_NCB_INCREMENT_PCT = 20;
export const DEFAULT_MAX_NCB_CAP_PCT = 100;
export const DEFAULT_CLAIM_PENALTY_PCT = 20;

/**
 * Evaluates Health Insurance Cumulative No-Claim Bonus (NCB) growth,
 * claim erosion penalties, and small-claim out-of-pocket breakeven logic.
 */
export function evaluateHealthInsuranceNcb(input: HealthNcbInput): HealthNcbReport {
  const base = Math.max(100000, input.baseSumInsuredInr);
  const years = Math.max(0, input.claimFreeYearsConsecutive);
  const incrementPct = input.annualNcbIncrementPct ?? DEFAULT_NCB_INCREMENT_PCT;
  const maxCapPct = input.maxNcbCapPct ?? DEFAULT_MAX_NCB_CAP_PCT;
  const claimAmount = Math.max(0, input.potentialClaimAmountInr);
  const penaltyPct = input.ncbPenaltyPerClaimPct ?? DEFAULT_CLAIM_PENALTY_PCT;

  // Current accumulated NCB
  const accumulatedPct = Math.min(maxCapPct, years * incrementPct);
  const currentNcbInr = Math.round(base * (accumulatedPct / 100));
  const totalCurrentCover = base + currentNcbInr;

  // Post claim NCB erosion
  const reducedPct = Math.max(0, accumulatedPct - penaltyPct);
  const postClaimNcbInr = Math.round(base * (reducedPct / 100));
  const ncbLostInr = currentNcbInr - postClaimNcbInr;
  const postClaimTotalCover = base + postClaimNcbInr;

  // Value of NCB loss vs claim payout
  const netLoss = ncbLostInr - claimAmount;
  const shouldPayOutOfPocket = ncbLostInr > claimAmount * 3 && claimAmount < 25000;

  return {
    baseSumInsuredInr: base,
    currentAccumulatedNcbInr: currentNcbInr,
    totalCurrentCoverInr: totalCurrentCover,
    ncbLostIfClaimFiledInr: ncbLostInr,
    projectedCoverAfterClaimInr: postClaimTotalCover,
    potentialClaimAmountInr: claimAmount,
    netFinancialLossIfClaimedInr: netLoss,
    claimDecisionVerdict: shouldPayOutOfPocket
      ? 'PAY_OUT_OF_POCKET_PROTECT_NCB'
      : 'FILE_INSURANCE_CLAIM',
    irdaiPortabilityRight:
      'Under IRDAI (Health Insurance) Regulations, entire accumulated NCB sum insured is 100% portable when switching insurers.',
    strategicAdvisory: shouldPayOutOfPocket
      ? `Filing a ₹${claimAmount.toLocaleString('en-IN')} claim will destroy ₹${ncbLostInr.toLocaleString('en-IN')} of free health coverage! Settle small expense out of pocket to protect your ₹${totalCurrentCover.toLocaleString('en-IN')} coverage.`
      : `Claim of ₹${claimAmount.toLocaleString('en-IN')} exceeds preservation threshold. File the claim.`,
  };
}

