export type ApyMonthlyPensionTier = 1000 | 2000 | 3000 | 4000 | 5000;

export interface ApyInput {
  entryAgeYears: number; // 18 to 40 years
  targetMonthlyPensionInr: ApyMonthlyPensionTier; // ₹1,000 to ₹5,000
}

export interface ApyReport {
  entryAgeYears: number;
  contributionTenureYears: number; // 60 - entryAge
  targetMonthlyPensionInr: number;
  monthlyContributionInr: number;
  totalSubscriberContributionOverTenureInr: number;
  guaranteedNomineeCorpusReturnInr: number; // Return of corpus to nominee on spouse death
  annualPensionPayoutInr: number; // monthlyPension * 12
  isEligibleAgeRange: boolean;
  complianceNotice: string;
}

// Official PFRDA APY Contribution Chart (sample base rates per ₹1,000 monthly pension at various ages)
// For age 18: ₹42/mo per 1k. For age 25: ₹76/mo per 1k. For age 30: ₹116/mo per 1k. For age 35: ₹181/mo per 1k. For age 40: ₹291/mo per 1k.
export const NOMINEE_CORPUS_MAP: Record<ApyMonthlyPensionTier, number> = {
  1000: 170000, // ₹1.7 Lakhs
  2000: 340000, // ₹3.4 Lakhs
  3000: 510000, // ₹5.1 Lakhs
  4000: 680000, // ₹6.8 Lakhs
  5000: 850000, // ₹8.5 Lakhs
};

/**
 * Calculates Atal Pension Yojana (APY) Sovereign Pension Contributions & Nominee Corpus.
 */
export function calculateApyPension(input: ApyInput): ApyReport {
  const age = Math.round(input.entryAgeYears);
  const isEligible = age >= 18 && age <= 40;
  const targetPension = input.targetMonthlyPensionInr;
  const tenure = Math.max(0, 60 - age);

  // Contribution per ₹1,000 pension formula based on entry age
  // Base at 18 is 42, rising to 291 at 40
  const ratePer1000 = Math.round(42 + Math.pow((age - 18) / 22, 1.4) * 249);
  const monthlyContribution = isEligible ? ratePer1000 * (targetPension / 1000) : 0;
  const totalContributed = monthlyContribution * tenure * 12;

  const nomineeCorpus = NOMINEE_CORPUS_MAP[targetPension];

  let notice = "";
  if (!isEligible) {
    notice = "Ineligible: APY entry age must be between 18 and 40 years. (Taxpayers filing ITR are excluded from new enrollments as of Oct 2022).";
  } else {
    notice = `Guaranteed by Government of India: ₹${targetPension.toLocaleString("en-IN")}/month lifelong pension for subscriber, then spouse, and ₹${nomineeCorpus.toLocaleString("en-IN")} returned to nominee.`;
  }

  return {
    entryAgeYears: age,
    contributionTenureYears: tenure,
    targetMonthlyPensionInr: targetPension,
    monthlyContributionInr: monthlyContribution,
    totalSubscriberContributionOverTenureInr: totalContributed,
    guaranteedNomineeCorpusReturnInr: nomineeCorpus,
    annualPensionPayoutInr: targetPension * 12,
    isEligibleAgeRange: isEligible,
    complianceNotice: notice,
  };
}

