/**
 * Feature 233: Section 80EEB Electric Vehicle (EV) Loan Interest ₹1.5 Lakhs Tax Deduction Tracker
 * Reference: Section 80EEB of Income Tax Act 1961 (inserted by Finance (No. 2) Act 2019).
 */

export interface Section80eebInput {
  loanSanctionDateIso: string; // "YYYY-MM-DD" - Must be between 2019-04-01 and 2023-03-31
  isElectricVehicle: boolean;
  isIndividualBorrower: boolean;
  isClaimedAsBusinessExpenseUnderSec36Or37: boolean; // Cannot double claim
  annualInterestPaidInFy: number;
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface Section80eebResult {
  isEligibleForDeduction: boolean;
  statutoryMaxCap: number; // ₹1,50,000
  loanSanctionWindowSatisfied: boolean; // Between April 1, 2019 and March 31, 2023
  interestPaidInFy: number;
  approvedDeductionAmount: number;
  unutilizedInterestCarriedOver: number;
  taxSavedEstimate: number;
  complianceReason: string;
}

const SECTION_80EEB_MAX_CAP = 150000;
const SANCTION_START = new Date("2019-04-01").getTime();
const SANCTION_END = new Date("2023-03-31").getTime();

export function calculateSection80eebEvDeduction(input: Section80eebInput): Section80eebResult {
  const {
    loanSanctionDateIso,
    isElectricVehicle,
    isIndividualBorrower,
    isClaimedAsBusinessExpenseUnderSec36Or37,
    annualInterestPaidInFy,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  const sanctionTime = new Date(loanSanctionDateIso).getTime();
  const isSanctionDateValid = sanctionTime >= SANCTION_START && sanctionTime <= SANCTION_END;

  // New Tax Regime check
  if (taxRegime === "NEW_TAX_REGIME") {
    return {
      isEligibleForDeduction: false,
      statutoryMaxCap: SECTION_80EEB_MAX_CAP,
      loanSanctionWindowSatisfied: isSanctionDateValid,
      interestPaidInFy: annualInterestPaidInFy,
      approvedDeductionAmount: 0,
      unutilizedInterestCarriedOver: annualInterestPaidInFy,
      taxSavedEstimate: 0,
      complianceReason:
        "Section 80EEB is unavailable under the New Tax Regime (Section 115BAC). Claimable only under Old Tax Regime.",
    };
  }

  // Non-individual or non-EV check
  if (!isIndividualBorrower || !isElectricVehicle) {
    return {
      isEligibleForDeduction: false,
      statutoryMaxCap: SECTION_80EEB_MAX_CAP,
      loanSanctionWindowSatisfied: isSanctionDateValid,
      interestPaidInFy: annualInterestPaidInFy,
      approvedDeductionAmount: 0,
      unutilizedInterestCarriedOver: annualInterestPaidInFy,
      taxSavedEstimate: 0,
      complianceReason: !isIndividualBorrower
        ? "Ineligible: Section 80EEB is available exclusively to individual taxpayers."
        : "Ineligible: Vehicle must be an Electric Vehicle (EV) equipped with electric propulsion.",
    };
  }

  // Double dip prohibition
  if (isClaimedAsBusinessExpenseUnderSec36Or37) {
    return {
      isEligibleForDeduction: false,
      statutoryMaxCap: SECTION_80EEB_MAX_CAP,
      loanSanctionWindowSatisfied: isSanctionDateValid,
      interestPaidInFy: annualInterestPaidInFy,
      approvedDeductionAmount: 0,
      unutilizedInterestCarriedOver: annualInterestPaidInFy,
      taxSavedEstimate: 0,
      complianceReason:
        "Prohibited Double Deduction: EV loan interest has already been claimed as a business expense under Section 36/37. Section 80EEB(2) bars dual deduction.",
    };
  }

  // Date window check
  if (!isSanctionDateValid) {
    return {
      isEligibleForDeduction: false,
      statutoryMaxCap: SECTION_80EEB_MAX_CAP,
      loanSanctionWindowSatisfied: false,
      interestPaidInFy: annualInterestPaidInFy,
      approvedDeductionAmount: 0,
      unutilizedInterestCarriedOver: annualInterestPaidInFy,
      taxSavedEstimate: 0,
      complianceReason: `Statutory Window Bar: Loan was sanctioned on ${loanSanctionDateIso}. Section 80EEB applies strictly to EV loans sanctioned between 1st April 2019 and 31st March 2023.`,
    };
  }

  const approved = Math.min(annualInterestPaidInFy, SECTION_80EEB_MAX_CAP);
  const unutilized = Math.max(0, annualInterestPaidInFy - approved);
  const taxSaved = Math.round(approved * ((taxpayerSlabRatePercent * 1.04) / 100));

  return {
    isEligibleForDeduction: true,
    statutoryMaxCap: SECTION_80EEB_MAX_CAP,
    loanSanctionWindowSatisfied: true,
    interestPaidInFy: annualInterestPaidInFy,
    approvedDeductionAmount: approved,
    unutilizedInterestCarriedOver: unutilized,
    taxSavedEstimate: taxSaved,
    complianceReason: `Section 80EEB Approved: ₹${approved.toLocaleString()} deducted on EV loan interest (up to ₹1.5L annual cap). Tax saved: ₹${taxSaved.toLocaleString()} at ${taxpayerSlabRatePercent}% slab.`,
  };
}

