/**
 * Feature 296: Section 80EEA Affordable Housing Loan Interest (₹1,50,000 Extra Deduction)
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 80EEA provides deduction for interest payable on loan sanctioned by a financial institution
 *   for acquisition of a residential house property.
 * - Eligibility Conditions:
 *   1) Loan Sanction Date: Between 1st April 2019 and 31st March 2022.
 *   2) Stamp Duty Value (SDV) of the residential property must NOT exceed ₹45,00,000 (₹45 Lakhs).
 *   3) Assessee should NOT own any residential house property on the date of sanction of the loan (first-time homebuyer).
 *   4) Assessee is not eligible to claim deduction under Section 80EE.
 * - Quantum of Deduction:
 *   - Up to ₹1,50,000 per financial year under Section 80EEA.
 *   - This deduction is in addition to the ₹2,00,000 deduction allowable under Section 24(b) for self-occupied property!
 *   - Combined potential interest deduction under Old Tax Regime: ₹3,50,000 per year!
 */

export interface Section80eeaInput {
  loanSanctionDateIso: string; // "YYYY-MM-DD"
  stampDutyValueOfProperty: number; // Max ₹45 Lakhs
  ownedAnyHouseOnSanctionDate: boolean;
  totalAnnualHomeLoanInterestPaid: number;
  claimingSection80EE: boolean;
  section24bInterestClaimed: number; // typically up to ₹2,00,000
}

export interface Section80eeaResult {
  isEligibleForSection80EEA: boolean;
  section24bDeduction: number;
  section80eeaDeduction: number;
  totalCombinedInterestDeduction: number;
  unutilizedInterest: number;
  disqualificationReasons: string[];
  statutorySummary: string[];
}

export const SEC_80EEA_MAX_PROPERTY_SDV = 4500000; // ₹45 Lakhs
export const SEC_80EEA_MAX_DEDUCTION = 150000; // ₹1.5 Lakhs
export const SEC_24B_MAX_SELF_OCCUPIED = 200000; // ₹2.0 Lakhs
export const COMBINED_MAX_INTEREST_SHELTER = SEC_24B_MAX_SELF_OCCUPIED + SEC_80EEA_MAX_DEDUCTION; // ₹3.5 Lakhs

export function evaluateSection80eeaDeduction(input: Section80eeaInput): Section80eeaResult {
  const {
    loanSanctionDateIso,
    stampDutyValueOfProperty,
    ownedAnyHouseOnSanctionDate,
    totalAnnualHomeLoanInterestPaid,
    claimingSection80EE,
    section24bInterestClaimed,
  } = input;

  const disqualificationReasons: string[] = [];
  const statutorySummary: string[] = [];

  // Check 1: Sanction Window (1 April 2019 to 31 March 2022)
  const sanctionDate = new Date(loanSanctionDateIso);
  const minDate = new Date("2019-04-01");
  const maxDate = new Date("2022-03-31");

  if (isNaN(sanctionDate.getTime()) || sanctionDate < minDate || sanctionDate > maxDate) {
    disqualificationReasons.push(
      "Section 80EEA(3)(i): Loan must be sanctioned between 1st April 2019 and 31st March 2022."
    );
  }

  // Check 2: Stamp duty value <= ₹45 Lakhs
  if (stampDutyValueOfProperty > SEC_80EEA_MAX_PROPERTY_SDV) {
    disqualificationReasons.push(
      `Section 80EEA(3)(ii): Stamp duty value (₹${stampDutyValueOfProperty.toLocaleString(
        "en-IN"
      )}) exceeds the statutory limit of ₹45,00,000.`
    );
  }

  // Check 3: First-time homebuyer
  if (ownedAnyHouseOnSanctionDate) {
    disqualificationReasons.push(
      "Section 80EEA(3)(iii): Assessee owned another residential house on the date of loan sanction."
    );
  }

  // Check 4: Section 80EE conflict
  if (claimingSection80EE) {
    disqualificationReasons.push(
      "Section 80EEA(2): Assessee claiming Section 80EE cannot simultaneously claim Section 80EEA."
    );
  }

  const sec24bAllowed = Math.min(
    totalAnnualHomeLoanInterestPaid,
    Math.min(section24bInterestClaimed, SEC_24B_MAX_SELF_OCCUPIED)
  );

  const interestRemainingFor80EEA = Math.max(0, totalAnnualHomeLoanInterestPaid - sec24bAllowed);

  if (disqualificationReasons.length > 0) {
    return {
      isEligibleForSection80EEA: false,
      section24bDeduction: sec24bAllowed,
      section80eeaDeduction: 0,
      totalCombinedInterestDeduction: sec24bAllowed,
      unutilizedInterest: Math.max(0, totalAnnualHomeLoanInterestPaid - sec24bAllowed),
      disqualificationReasons,
      statutorySummary: [
        "Section 80EEA deduction denied due to statutory condition breach. Standard Section 24(b) applies.",
      ],
    };
  }

  const sec80eeaAllowed = Math.min(interestRemainingFor80EEA, SEC_80EEA_MAX_DEDUCTION);
  const totalCombined = sec24bAllowed + sec80eeaAllowed;
  const unutilized = Math.max(0, totalAnnualHomeLoanInterestPaid - totalCombined);

  statutorySummary.push(
    `Claimed ₹${sec24bAllowed.toLocaleString("en-IN")} under Section 24(b) (self-occupied cap: ₹2,00,000).`
  );
  statutorySummary.push(
    `Claimed ₹${sec80eeaAllowed.toLocaleString("en-IN")} additional deduction under Section 80EEA (cap: ₹1,50,000).`
  );
  statutorySummary.push(
    `Total combined statutory interest shelter: ₹${totalCombined.toLocaleString("en-IN")} (Max: ₹3,50,000).`
  );

  return {
    isEligibleForSection80EEA: true,
    section24bDeduction: sec24bAllowed,
    section80eeaDeduction: sec80eeaAllowed,
    totalCombinedInterestDeduction: totalCombined,
    unutilizedInterest: unutilized,
    disqualificationReasons: [],
    statutorySummary,
  };
}

