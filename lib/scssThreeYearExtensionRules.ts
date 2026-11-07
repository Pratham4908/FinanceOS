/**
 * Feature 238: Post Office Senior Citizen Savings Scheme (SCSS) 3-Year Extension Window (Rule 8)
 * Reference: Senior Citizens Savings Scheme Rules 2019, Rule 8, MOF Notification G.S.R. 825(E) Nov 2023.
 */

export interface ScssExtensionInput {
  principalDepositAmount: number; // Max ₹30 Lakhs
  accountInitialMaturityDateIso: string; // "YYYY-MM-DD"
  extensionApplicationDateIso: string; // "YYYY-MM-DD" - Must be within 1 year of maturity
  monthsCompletedInExtensionPeriod: number; // 0 to 36 months
  applicableInterestRatePercent?: number; // 8.2% p.a.
}

export interface ScssExtensionResult {
  isExtensionPermitted: boolean;
  daysSinceInitialMaturity: number;
  isWithinOneYearApplicationWindow: boolean;
  extensionTenureYears: number; // 3 years block
  quarterlyInterestPayout: number;
  annualInterestPayout: number;
  isPenaltyFreePrematureClosureAllowed: boolean; // Allowed after 1 year (12 months) in extended period
  applicablePrematurePenaltyPercent: number; // 0% after 1 year, 1% if < 1 year in extended block
  statutoryGuidance: string;
}

export function evaluateScssExtensionRules(input: ScssExtensionInput): ScssExtensionResult {
  const {
    principalDepositAmount,
    accountInitialMaturityDateIso,
    extensionApplicationDateIso,
    monthsCompletedInExtensionPeriod,
    applicableInterestRatePercent = 8.2,
  } = input;

  const matDate = new Date(accountInitialMaturityDateIso);
  const appDate = new Date(extensionApplicationDateIso);
  const diffDays = Math.floor((appDate.getTime() - matDate.getTime()) / (1000 * 60 * 60 * 24));

  // Must apply within 1 year (365 days) from maturity
  const isWithin1Year = diffDays >= 0 && diffDays <= 365;

  if (!isWithin1Year) {
    return {
      isExtensionPermitted: false,
      daysSinceInitialMaturity: diffDays,
      isWithinOneYearApplicationWindow: false,
      extensionTenureYears: 3,
      quarterlyInterestPayout: 0,
      annualInterestPayout: 0,
      isPenaltyFreePrematureClosureAllowed: false,
      applicablePrematurePenaltyPercent: 0,
      statutoryGuidance: `Extension Window Expired: Application made on day ${diffDays} (> 1 year from maturity). Account automatically downgraded to Post Office Savings Account (POSA 4.0%) rate under Rule 8(2).`,
    };
  }

  // Quarterly interest payout = (Principal * Rate) / 400
  const quarterlyInterest = Math.round((principalDepositAmount * applicableInterestRatePercent) / 400);
  const annualInterest = quarterlyInterest * 4;

  // Rule 8(3): During the extended period, the account may be closed at any time after the expiry
  // of one year from the date of extension without any deduction/penalty!
  const isAfter1YearInExtension = monthsCompletedInExtensionPeriod >= 12;
  const penalty = isAfter1YearInExtension ? 0.0 : 1.0;

  return {
    isExtensionPermitted: true,
    daysSinceInitialMaturity: diffDays,
    isWithinOneYearApplicationWindow: true,
    extensionTenureYears: 3,
    quarterlyInterestPayout: quarterlyInterest,
    annualInterestPayout: annualInterest,
    isPenaltyFreePrematureClosureAllowed: isAfter1YearInExtension,
    applicablePrematurePenaltyPercent: penalty,
    statutoryGuidance: isAfter1YearInExtension
      ? `3-Year Block Extension Active: Over 12 months completed in extension period. Account can now be closed prematurely with 0% PENALTY (Rule 8(3) sovereign privilege). Full 8.2% quarterly interest of ₹${quarterlyInterest.toLocaleString()} credited.`
      : `3-Year Block Extension Active: Within first 12 months of extension. Closure carries 1.0% deduction. Retain until 12 months to unlock 0% penalty exit.`,
  };
}

