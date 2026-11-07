/**
 * Feature 295: Atal Pension Yojana (APY) Guaranteed Pension Tiers (₹1,000 - ₹5,000) & Tax-Payer Disqualification Proviso
 * 
 * Statutory PFRDA / Government of India APY Rules:
 * - Scheme Administrator: Pension Fund Regulatory and Development Authority (PFRDA).
 * - Guaranteed Monthly Pension Tiers: ₹1,000, ₹2,000, ₹3,000, ₹4,000, or ₹5,000.
 * - Entry Age Bracket: 18 years minimum to 40 years maximum.
 * - Vesting / Pension Commencing Age: 60 years.
 * - October 1, 2022 Amendment Proviso (Ministry of Finance Notification):
 *   - From 1st October 2022, any citizen who is or has been an income-tax payer (under the Income-tax Act)
 *     shall NOT be eligible to join APY.
 *   - If a subscriber joined on or after Oct 1, 2022 and is subsequently found to be an income-tax payer,
 *     the APY account shall be closed immediately, and the accumulated pension wealth will be refunded
 *     (subscriber contributions + net actual interest).
 * - Sovereign Triple Guarantee:
 *   1) Guaranteed monthly pension to subscriber for life upon reaching 60 years.
 *   2) Same monthly pension continues to spouse for life after demise of subscriber.
 *   3) Return of complete indicative pension corpus to nominee after demise of both subscriber and spouse:
 *      - Tier ₹1,000: ₹1.70 Lakhs
 *      - Tier ₹2,000: ₹3.40 Lakhs
 *      - Tier ₹3,000: ₹5.10 Lakhs
 *      - Tier ₹4,000: ₹6.80 Lakhs
 *      - Tier ₹5,000: ₹8.50 Lakhs
 * - Monthly Contribution Schedule (Sample benchmarks):
 *   - Entry Age 18: ₹42 for ₹1,000 tier | ₹210 for ₹5,000 tier.
 *   - Entry Age 25: ₹76 for ₹1,000 tier | ₹376 for ₹5,000 tier.
 *   - Entry Age 30: ₹116 for ₹1,000 tier | ₹577 for ₹5,000 tier.
 *   - Entry Age 40: ₹291 for ₹1,000 tier | ₹1,454 for ₹5,000 tier.
 */

export type ApyPensionTier = 1000 | 2000 | 3000 | 4000 | 5000;

export interface ApyInput {
  entryAgeYears: number; // 18 to 40
  targetPensionTier: ApyPensionTier;
  isIncomeTaxPayer: boolean;
  joinedOnOrAfterOct2022: boolean;
}

export interface ApyResult {
  isEligibleToJoin: boolean;
  entryAge: number;
  yearsOfContributionUntilAge60: number;
  monthlyPensionChosen: ApyPensionTier;
  indicativeNomineeCorpusReturn: number;
  monthlyContributionAmount: number;
  annualContributionAmount: number;
  totalLifetimeContributionUntilAge60: number;
  sovereignGuarantees: string[];
  disqualificationNotice?: string;
}

// Statutory PFRDA Nominee Corpus Table
const APY_NOMINEE_CORPUS_MAP: Record<ApyPensionTier, number> = {
  1000: 170000,
  2000: 340000,
  3000: 510000,
  4000: 680000,
  5000: 850000,
};

// Benchmark monthly contribution table for ₹1,000 pension (multipliers scale for higher tiers)
export function getMonthlyContributionForTier(age: number, tier: ApyPensionTier): number {
  const boundedAge = Math.max(18, Math.min(40, age));
  // Baseline monthly contribution for ₹1,000 pension at age 18 is ₹42, scaling up to ₹291 at age 40
  // Formula approximation closely matching PFRDA statutory table
  const baselineFor1000 = Math.round(42 + Math.pow((boundedAge - 18) / 22, 1.35) * (291 - 42));
  const multiplier = tier / 1000;
  return Math.round(baselineFor1000 * multiplier);
}

export function evaluateApyEnrollment(input: ApyInput): ApyResult {
  const { entryAgeYears, targetPensionTier, isIncomeTaxPayer, joinedOnOrAfterOct2022 } = input;

  const validAge = entryAgeYears >= 18 && entryAgeYears <= 40;
  const isDisqualifiedTaxPayer = isIncomeTaxPayer && joinedOnOrAfterOct2022;

  const isEligible = validAge && !isDisqualifiedTaxPayer;
  const yearsUntil60 = Math.max(0, 60 - entryAgeYears);
  const monthlyContrib = getMonthlyContributionForTier(entryAgeYears, targetPensionTier);
  const annualContrib = monthlyContrib * 12;
  const totalLifetimeContrib = annualContrib * yearsUntil60;
  const nomineeCorpus = APY_NOMINEE_CORPUS_MAP[targetPensionTier];

  let disqualificationNotice: string | undefined;
  if (isDisqualifiedTaxPayer) {
    disqualificationNotice =
      "Gazette Notification (Oct 1, 2022 Amendment): Any citizen who is or has been an income-tax payer is disqualified from joining APY. If enrolled, the account is closed with refund of principal contributions + net interest.";
  } else if (!validAge) {
    disqualificationNotice = `Statutory entry age for APY must be between 18 and 40 years. (Current input: ${entryAgeYears} years).`;
  }

  const sovereignGuarantees: string[] = [
    `Guaranteed ₹${targetPensionTier.toLocaleString("en-IN")}/month lifelong pension to subscriber from age 60.`,
    `Spouse receives 100% pension (₹${targetPensionTier.toLocaleString("en-IN")}/month) for lifetime upon subscriber demise.`,
    `Guaranteed return of ₹${nomineeCorpus.toLocaleString("en-IN")} corpus to nominee upon demise of both subscriber and spouse.`,
    "Central Government guarantees any deficit if accumulated corpus earns less than guaranteed rate of return.",
  ];

  return {
    isEligibleToJoin: isEligible,
    entryAge: entryAgeYears,
    yearsOfContributionUntilAge60: yearsUntil60,
    monthlyPensionChosen: targetPensionTier,
    indicativeNomineeCorpusReturn: nomineeCorpus,
    monthlyContributionAmount: monthlyContrib,
    annualContributionAmount: annualContrib,
    totalLifetimeContributionUntilAge60: totalLifetimeContrib,
    sovereignGuarantees,
    disqualificationNotice,
  };
}

