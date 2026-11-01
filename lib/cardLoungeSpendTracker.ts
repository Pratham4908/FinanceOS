export interface CardLoungeRule {
  cardName: string; // e.g. "ICICI Sapphiro", "HDFC Regalia Gold", "SBI Prime"
  quarterlySpendThresholdInr: number; // e.g. ₹35,000, ₹50,000, ₹1,00,000
  complimentaryVisitsPerQuarter: number; // e.g. 2 visits or 4 visits
  guestFeePayableIfThresholdMissedInr: number; // standard ₹1,200 to ₹2,500 + GST
}

export interface CardLoungeSpendInput {
  cardRule: CardLoungeRule;
  currentQuarterSpendSoFarInr: number; // e.g. ₹28,000
  plannedLoungeVisitsThisQuarter: number; // e.g. 2 visits
}

export interface CardLoungeReport {
  cardName: string;
  quarterlySpendThresholdInr: number;
  currentQuarterSpendInr: number;
  remainingSpendToUnlockLoungeInr: number;
  isLoungeUnlocked: boolean;
  complimentaryVisitsAvailable: number;
  guestFeesAvoidedInr: number;
  spendProgressPct: number;
  actionGuidance: string;
}

/**
 * Tracks Credit Card Minimum Quarterly Spend Requirement for Free Domestic & International Airport Lounge Access.
 */
export function evaluateCardLoungeEligibility(input: CardLoungeSpendInput): CardLoungeReport {
  const threshold = Math.max(1, input.cardRule.quarterlySpendThresholdInr);
  const spent = Math.max(0, input.currentQuarterSpendSoFarInr);
  const isUnlocked = spent >= threshold;
  const remaining = Math.max(0, threshold - spent);
  const progressPct = Number((Math.min(100, (spent / threshold) * 100)).toFixed(1));

  const visits = isUnlocked ? input.cardRule.complimentaryVisitsPerQuarter : 0;
  const guestFee = input.cardRule.guestFeePayableIfThresholdMissedInr;
  const feesSaved = isUnlocked ? input.plannedLoungeVisitsThisQuarter * guestFee : 0;

  let guidance = "";
  if (isUnlocked) {
    guidance = `Lounge Access UNLOCKED! You have met the ₹${threshold.toLocaleString("en-IN")} threshold. Enjoy ${input.cardRule.complimentaryVisitsPerQuarter} free visits this quarter.`;
  } else {
    guidance = `Spend ₹${remaining.toLocaleString("en-IN")} more before quarter end to unlock ${input.cardRule.complimentaryVisitsPerQuarter} free airport lounge visits and avoid ₹${guestFee} guest lounge charges.`;
  }

  return {
    cardName: input.cardRule.cardName,
    quarterlySpendThresholdInr: threshold,
    currentQuarterSpendInr: spent,
    remainingSpendToUnlockLoungeInr: remaining,
    isLoungeUnlocked: isUnlocked,
    complimentaryVisitsAvailable: visits,
    guestFeesAvoidedInr: feesSaved,
    spendProgressPct: progressPct,
    actionGuidance: guidance,
  };
}

