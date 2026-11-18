/**
 * Feature 312: Section 80E Education Loan Interest (Unlimited Deduction for 8 Years)
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 80E of the Income-tax Act, 1961.
 * - Eligible Taxpayer: Individual only.
 * - Purpose of Loan: Higher education (graduate or post-graduate studies, technical or professional courses)
 *   in India or overseas.
 * - Beneficiary: Loan taken for higher education of:
 *   (a) Assessee self, (b) Spouse, (c) Children, or (d) Student for whom assessee is legal guardian.
 * - Approved Lenders: Banking company, financial institution, or approved charitable institution.
 * - Quantum of Deduction:
 *   - UNLIMITED! There is NO upper statutory monetary cap under Section 80E!
 *   - Entire interest amount paid during the financial year is 100% deductible from gross total income.
 *   - Principal repayment is NOT deductible under Section 80E (principal does not qualify).
 * - Statutory Period of Deduction:
 *   - Allowed for eight (8) consecutive assessment years starting from the assessment year in which
 *     the assessee begins paying the interest on the loan, OR until the interest is paid in full, whichever is earlier.
 */

export interface Section80eInput {
  isIndividualBorrower: boolean;
  annualInterestPaidInFy: number;
  principalRepaidInFy: number;
  consecutiveYearOfClaim: number; // 1 to 10 (Max 8 allowed)
  isFromApprovedFinancialInstitution: boolean;
  isForHigherEducation: boolean;
}

export interface Section80eResult {
  isEligibleForSection80E: boolean;
  consecutiveYearNumber: number;
  isWithinEightYearWindow: boolean;
  deductibleInterestAmount: number;
  nonDeductiblePrincipalAmount: number;
  remainingEligibleYears: number;
  disqualificationReasons: string[];
  statutoryAdvisory: string[];
}

export const SEC_80E_MAX_CONSECUTIVE_YEARS = 8;

export function evaluateSection80eEducationLoan(input: Section80eInput): Section80eResult {
  const {
    isIndividualBorrower,
    annualInterestPaidInFy,
    principalRepaidInFy,
    consecutiveYearOfClaim,
    isFromApprovedFinancialInstitution,
    isForHigherEducation,
  } = input;

  const disqualificationReasons: string[] = [];
  const statutoryAdvisory: string[] = [];

  if (!isIndividualBorrower) {
    disqualificationReasons.push("Section 80E(1): Deduction is exclusively available to Individual taxpayers.");
  }

  if (!isFromApprovedFinancialInstitution) {
    disqualificationReasons.push(
      "Section 80E(3)(a): Loan must be from a banking company, financial institution, or approved charitable institution (loans from relatives/employers do not qualify)."
    );
  }

  if (!isForHigherEducation) {
    disqualificationReasons.push(
      "Section 80E(3)(c): Loan must be exclusively for Higher Education (after passing Senior Secondary Examination)."
    );
  }

  const isWithinEightYears =
    consecutiveYearOfClaim >= 1 && consecutiveYearOfClaim <= SEC_80E_MAX_CONSECUTIVE_YEARS;
  if (!isWithinEightYears) {
    disqualificationReasons.push(
      `Section 80E(2): Claim period is Year ${consecutiveYearOfClaim}. Statutory deduction is restricted to a maximum of 8 consecutive assessment years.`
    );
  }

  const interest = Math.max(0, annualInterestPaidInFy);
  const principal = Math.max(0, principalRepaidInFy);

  const isEligible = disqualificationReasons.length === 0;
  const remainingYears = isWithinEightYears ? SEC_80E_MAX_CONSECUTIVE_YEARS - consecutiveYearOfClaim : 0;

  if (isEligible) {
    statutoryAdvisory.push(
      `100% Interest Deduction Allowed: ₹${interest.toLocaleString(
        "en-IN"
      )} is fully deductible with ZERO upper ceiling.`
    );
    statutoryAdvisory.push(
      `Claim Year ${consecutiveYearOfClaim} of 8: You have ${remainingYears} more eligible assessment years remaining for this loan.`
    );
    if (principal > 0) {
      statutoryAdvisory.push(
        `Principal repayment of ₹${principal.toLocaleString(
          "en-IN"
        )} does NOT qualify under Section 80E (interest only).`
      );
    }
  }

  return {
    isEligibleForSection80E: isEligible,
    consecutiveYearNumber: consecutiveYearOfClaim,
    isWithinEightYearWindow: isWithinEightYears,
    deductibleInterestAmount: isEligible ? interest : 0,
    nonDeductiblePrincipalAmount: principal,
    remainingEligibleYears: remainingYears,
    disqualificationReasons,
    statutoryAdvisory,
  };
}

