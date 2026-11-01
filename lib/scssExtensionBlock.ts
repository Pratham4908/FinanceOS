export interface ScssExtensionInput {
  maturedScssCorpusInr: number; // e.g. ₹30,00,000
  extensionInterestRatePct?: number; // Currently 8.20%
  extensionDurationYears?: number; // Standard 3-year block
  monthsElapsedSinceExtension?: number; // e.g. 14 months (evaluating premature exit)
}

export interface ScssExtensionReport {
  extendedPrincipalInr: number;
  extensionBlockYears: number; // 3 years
  annualQuarterlyPayoutInr: number;
  perQuarterPayoutInr: number;
  total3YearExtensionInterestInr: number;
  isPrematureExitPermitted: boolean;
  prematurePenaltyPct: number; // 1% if closed within 1 yr, 0% after 1 yr
  prematureExitPenaltyAmountInr: number;
  netPayoutOnPrematureExitInr: number;
  unlimitedExtensionRuleActive: boolean; // Amended 2023 rule
  strategicAdvisory: string;
}

export const SCSS_EXTENSION_BLOCK_YEARS = 3;
export const SCSS_DEFAULT_EXTENSION_RATE_PCT = 8.20;

/**
 * Models Senior Citizen Savings Scheme (SCSS) 3-year block extension rules (amended 2023),
 * evaluating unlimited block extensions, 8.2% quarterly payouts, and 0% penalty after 1 year.
 */
export function calculateScssExtensionBlock(input: ScssExtensionInput): ScssExtensionReport {
  const principal = Math.max(1000, input.maturedScssCorpusInr);
  const ratePct = input.extensionInterestRatePct ?? SCSS_DEFAULT_EXTENSION_RATE_PCT;
  const elapsed = Math.max(0, input.monthsElapsedSinceExtension ?? 36);

  const annualInterest = Math.round(principal * (ratePct / 100));
  const quarterlyInterest = Math.round(annualInterest / 4);
  const total3Year = annualInterest * SCSS_EXTENSION_BLOCK_YEARS;

  // Penalty rule for extension:
  // If closed within 1 year (12 months): 1% penalty on deposit
  // If closed after 1 year: ZERO penalty!
  let penaltyPct = 0;
  if (elapsed < 12) {
    penaltyPct = 1.0;
  }

  const penaltyAmt = Math.round(principal * (penaltyPct / 100));
  const netExitPayout = principal - penaltyAmt;

  return {
    extendedPrincipalInr: principal,
    extensionBlockYears: SCSS_EXTENSION_BLOCK_YEARS,
    annualQuarterlyPayoutInr: annualInterest,
    perQuarterPayoutInr: quarterlyInterest,
    total3YearExtensionInterestInr: total3Year,
    isPrematureExitPermitted: true,
    prematurePenaltyPct: penaltyPct,
    prematureExitPenaltyAmountInr: penaltyAmt,
    netPayoutOnPrematureExitInr: netExitPayout,
    unlimitedExtensionRuleActive: true,
    strategicAdvisory: `3-YEAR EXTENSION ACTIVE: Earn ₹${quarterlyInterest.toLocaleString('en-IN')}/quarter at 8.2% sovereign rate (+₹${total3Year.toLocaleString('en-IN')} over 3 years). Under the 2023 Amendment, you can extend in unlimited 3-year blocks and exit with 0% penalty after Year 1!`,
  };
}
