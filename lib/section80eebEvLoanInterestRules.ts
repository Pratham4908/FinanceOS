/**
 * Feature 303: Section 80EEB Electric Vehicle Loan Interest (₹1,50,000 Deduction)
 * 
 * Statutory Income Tax Act Provisions:
 * - Inserted by Finance (No. 2) Act, 2019 to promote green mobility and electric vehicles.
 * - Quantum of Deduction:
 *   - Deduction in respect of interest payable on loan taken by an Individual for the purpose of purchasing an Electric Vehicle (EV).
 *   - Maximum statutory deduction: Up to ₹1,50,000 per financial year!
 * - Statutory Eligibility Conditions under Section 80EEB(2):
 *   1) Taxpayer Type: Individual assessee only (not HUF, Firm, or Company).
 *   2) Loan Sanction Window: The loan must be sanctioned by a financial institution or NBFC
 *      between 1st April 2019 and 31st March 2023.
 *   3) Electric Vehicle Definition: Vehicle propelled exclusively by an electric motor whose traction energy
 *      is supplied exclusively by traction battery (2-wheelers, 3-wheelers, or 4-wheelers all qualify).
 * - Anti-Double Dipping Rule (Section 80EEB(3)):
 *   - Where a deduction under this section is allowed for any interest, no deduction shall be allowed
 *     for such interest under any other provision of this Act (e.g. business expenses under Section 36).
 * - Tenure of Deduction:
 *   - Allowed for assessment year commencing on 1st April 2020 and subsequent assessment years until the loan is fully repaid.
 */

export interface Section80eebInput {
  isIndividual: boolean;
  loanSanctionDateIso: string; // Must be between 2019-04-01 and 2023-03-31
  isElectricVehicle: boolean;
  isLoanFromFinancialInstitutionOrNbfc: boolean;
  annualInterestPayable: number;
  isClaimedAsBusinessExpense: boolean;
}

export interface Section80eebResult {
  isEligibleForSection80EEB: boolean;
  deductionAllowedUnder80EEB: number;
  unutilizedInterest: number;
  disqualificationReasons: string[];
  statutorySummary: string[];
}

export const SEC_80EEB_MAX_DEDUCTION = 150000; // ₹1,50,000

export function evaluateSection80eebDeduction(input: Section80eebInput): Section80eebResult {
  const {
    isIndividual,
    loanSanctionDateIso,
    isElectricVehicle,
    isLoanFromFinancialInstitutionOrNbfc,
    annualInterestPayable,
    isClaimedAsBusinessExpense,
  } = input;

  const disqualificationReasons: string[] = [];
  const statutorySummary: string[] = [];

  // Condition 1: Individual assessee only
  if (!isIndividual) {
    disqualificationReasons.push("Section 80EEB(1): Deduction is available only to Individual taxpayers.");
  }

  // Condition 2: Sanction date between 1 April 2019 and 31 March 2023
  const sanctionDate = new Date(loanSanctionDateIso);
  const minDate = new Date("2019-04-01");
  const maxDate = new Date("2023-03-31");

  if (isNaN(sanctionDate.getTime()) || sanctionDate < minDate || sanctionDate > maxDate) {
    disqualificationReasons.push(
      "Section 80EEB(2)(i): EV loan must have been sanctioned between 1st April 2019 and 31st March 2023."
    );
  }

  // Condition 3: Must be an Electric Vehicle
  if (!isElectricVehicle) {
    disqualificationReasons.push(
      "Section 80EEB(4)(a): Vehicle must be an Electric Vehicle powered exclusively by electric traction battery."
    );
  }

  // Condition 4: Loan from bank or NBFC
  if (!isLoanFromFinancialInstitutionOrNbfc) {
    disqualificationReasons.push(
      "Section 80EEB(2)(ii): Loan must be from a banking company, financial institution, or registered NBFC."
    );
  }

  // Condition 5: Anti-double dipping
  if (isClaimedAsBusinessExpense) {
    disqualificationReasons.push(
      "Section 80EEB(3): Interest claimed under business expense cannot be simultaneously claimed under Section 80EEB."
    );
  }

  const interest = Math.max(0, annualInterestPayable);

  if (disqualificationReasons.length > 0) {
    return {
      isEligibleForSection80EEB: false,
      deductionAllowedUnder80EEB: 0,
      unutilizedInterest: interest,
      disqualificationReasons,
      statutorySummary: ["Section 80EEB deduction disqualified."],
    };
  }

  const deductionAllowed = Math.min(interest, SEC_80EEB_MAX_DEDUCTION);
  const unutilized = Math.max(0, interest - deductionAllowed);

  statutorySummary.push(
    `Claimed ₹${deductionAllowed.toLocaleString("en-IN")} tax deduction under Section 80EEB for EV loan interest.`
  );
  if (unutilized > 0) {
    statutorySummary.push(
      `₹${unutilized.toLocaleString("en-IN")} interest exceeds the statutory annual ceiling of ₹1,50,000.`
    );
  }
  statutorySummary.push("Deduction continues every year until loan principal and interest are fully liquidated.");

  return {
    isEligibleForSection80EEB: true,
    deductionAllowedUnder80EEB: deductionAllowed,
    unutilizedInterest: unutilized,
    disqualificationReasons: [],
    statutorySummary,
  };
}

