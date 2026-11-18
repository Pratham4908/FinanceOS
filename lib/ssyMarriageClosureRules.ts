/**
 * Feature 308: Sukanya Samriddhi Yojana (SSY) Marriage 100% Account Closure Rules (Age 18 & 1-Month Notice)
 * 
 * Statutory Sukanya Samriddhi Account Scheme Rules (Rule 13):
 * - Normal Maturity: 21 years from account opening date.
 * - Premature 100% Closure for Marriage:
 *   - Allowed ONLY on the marriage of the girl child beneficiary, provided:
 *     1) Girl Child Age: She must have attained the age of eighteen (18) years on the date of marriage.
 *        No premature closure permitted for child marriage under any circumstances.
 *     2) Application Window: The application for closure must be submitted:
 *        - Not earlier than one (1) month before the intended date of marriage, OR
 *        - Within three (3) months after the date of marriage.
 *     3) Mandatory Documents:
 *        - Proof of age (Birth certificate, Aadhaar, Class 10 certificate) confirming age >= 18.
 *        - Marriage invitation / certificate and a declaration on non-judicial stamp paper / affidavit.
 * - Tax Exemption under Section 10(11A):
 *   - The entire accumulated corpus (all deposits + compounding interest) is 100% EXEMPT from income tax
 *     under Section 10(11A) on marriage closure!
 */

export interface SsyMarriageClosureInput {
  girlChildAgeYears: number; // Must be >= 18
  accumulatedCorpusBalance: number;
  marriageDateIso: string; // YYYY-MM-DD
  applicationDateIso: string; // YYYY-MM-DD
  hasProofOfAge: boolean;
  hasMarriageAffidavit: boolean;
}

export interface SsyMarriageClosureResult {
  isMarriageClosurePermitted: boolean;
  isGirlChildEighteenOrOlder: boolean;
  isWithinApplicationWindow: boolean;
  daysDifferenceFromMarriage: number;
  totalMaturityProceedsDisbursed: number;
  taxStatus: string;
  disqualificationReasons: string[];
  operationalRequirements: string[];
}

export const SSY_MIN_MARRIAGE_AGE = 18;

export function evaluateSsyMarriageClosure(
  input: SsyMarriageClosureInput
): SsyMarriageClosureResult {
  const {
    girlChildAgeYears,
    accumulatedCorpusBalance,
    marriageDateIso,
    applicationDateIso,
    hasProofOfAge,
    hasMarriageAffidavit,
  } = input;

  const disqualificationReasons: string[] = [];
  const operationalRequirements: string[] = [];

  const isAgeValid = girlChildAgeYears >= SSY_MIN_MARRIAGE_AGE;
  if (!isAgeValid) {
    disqualificationReasons.push(
      `Rule 13(1) Violation: Girl child age is ${girlChildAgeYears} years. Must be at least 18 years on the date of marriage. Child marriage closures are strictly prohibited.`
    );
  }

  const mDate = new Date(marriageDateIso);
  const aDate = new Date(applicationDateIso);

  // Calculate day difference (positive = application is after marriage, negative = before marriage)
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysDiff = Math.round((aDate.getTime() - mDate.getTime()) / msPerDay);

  // Application window: -30 days (1 month before) to +90 days (3 months after)
  const isWithinWindow = daysDiff >= -30 && daysDiff <= 90;
  if (!isWithinWindow) {
    if (daysDiff < -30) {
      disqualificationReasons.push(
        `Application is ${Math.abs(daysDiff)} days prior to marriage. Rule 13 restricts applications to not earlier than 1 month (30 days) before marriage.`
      );
    } else {
      disqualificationReasons.push(
        `Application is ${daysDiff} days after marriage. Rule 13 restricts applications to within 3 months (90 days) after marriage date.`
      );
    }
  }

  if (!hasProofOfAge) {
    disqualificationReasons.push("Age verification document (Birth certificate / 10th marksheet) is mandatory.");
  }

  if (!hasMarriageAffidavit) {
    disqualificationReasons.push("Marriage affidavit/declaration confirming marriage date and details is mandatory.");
  }

  const isPermitted = disqualificationReasons.length === 0;
  const balance = Math.max(0, accumulatedCorpusBalance);

  if (isPermitted) {
    operationalRequirements.push(
      `100% of accumulated balance (₹${balance.toLocaleString(
        "en-IN"
      )}) will be transferred to girl child's savings bank account.`
    );
    operationalRequirements.push(
      "Section 10(11A) Exemption: Entire payout including accumulated compound interest is 100% TAX-FREE."
    );
    operationalRequirements.push("Account stands closed upon final disbursement.");
  }

  return {
    isMarriageClosurePermitted: isPermitted,
    isGirlChildEighteenOrOlder: isAgeValid,
    isWithinApplicationWindow: isWithinWindow,
    daysDifferenceFromMarriage: daysDiff,
    totalMaturityProceedsDisbursed: isPermitted ? balance : 0,
    taxStatus: "Section 10(11A) 100% Tax-Free (EEE Status)",
    disqualificationReasons,
    operationalRequirements,
  };
}

