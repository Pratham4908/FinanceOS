/**
 * Feature 292: Section 80U / 80DD Flat ₹75,000 / ₹1,25,000 Disability Deduction & Form 10-IA Validator
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 80U: Deduction in case of a person with disability. Available to a Resident Individual assessee who is certified by medical authority to be a person with disability.
 * - Section 80DD: Deduction in respect of maintenance including medical treatment of a dependent who is a person with disability. Available to Resident Individuals and HUFs.
 *   (Dependent includes spouse, children, parents, brothers and sisters wholly or mainly dependent on the assessee).
 * - Statutory Flat Deduction Slabs (independent of actual expenses incurred):
 *   - Disability (at least 40% but less than 80%): ₹75,000 flat deduction.
 *   - Severe Disability (80% or more): ₹1,25,000 flat deduction.
 * - Anti-Double Dipping Proviso:
 *   - If an individual claims deduction under Section 80U for themselves, no dependent deduction under Section 80DD
 *     can be claimed by their family member for the same individual.
 * - Compliance Requirement:
 *   - Mandatory medical certificate in Form 10-IA issued by a designated medical authority (e.g. Neurologist, Civil Surgeon, Chief Medical Officer).
 *   - If validity period of Form 10-IA expires, a fresh certificate is mandatory for subsequent assessment years.
 */

export type DisabilityClaimType = "SECTION_80U_SELF" | "SECTION_80DD_DEPENDENT";
export type DisabilitySeverity = "MILD_UNDER_40" | "DISABILITY_40_TO_79" | "SEVERE_DISABILITY_80_PLUS";

export interface DisabilityDeductionInput {
  claimType: DisabilityClaimType;
  severity: DisabilitySeverity;
  hasValidForm10IA: boolean;
  isDependentAlsoClaiming80UForSelf?: boolean;
  actualMedicalExpenditureIncurred?: number; // Slices test that deduction is flat, not tied to expenditure
  isResidentAssessee: boolean;
}

export interface DisabilityDeductionResult {
  claimType: DisabilityClaimType;
  severity: DisabilitySeverity;
  isDeductionAllowed: boolean;
  statutoryDeductionAmount: number;
  form10IAStatus: "VALID" | "MISSING_OR_EXPIRED";
  doubleClaimConflictDetected: boolean;
  disqualificationReason?: string;
  statutoryNotes: string[];
}

export const SEC_80_FLAT_DISABILITY_DEDUCTION = 75000;
export const SEC_80_FLAT_SEVERE_DISABILITY_DEDUCTION = 125000;

export function evaluateDisabilityDeduction(input: DisabilityDeductionInput): DisabilityDeductionResult {
  const {
    claimType,
    severity,
    hasValidForm10IA,
    isDependentAlsoClaiming80UForSelf = false,
    isResidentAssessee,
  } = input;

  const statutoryNotes: string[] = [];

  // Non-resident exclusion
  if (!isResidentAssessee) {
    return {
      claimType,
      severity,
      isDeductionAllowed: false,
      statutoryDeductionAmount: 0,
      form10IAStatus: hasValidForm10IA ? "VALID" : "MISSING_OR_EXPIRED",
      doubleClaimConflictDetected: false,
      disqualificationReason: "Sections 80U and 80DD are available only to Resident Individuals and HUFs.",
      statutoryNotes: ["Non-resident assessees are statutorily ineligible for Chapter VI-A disability deductions."],
    };
  }

  // Double claiming prohibition under Section 80DD(1) Proviso
  if (claimType === "SECTION_80DD_DEPENDENT" && isDependentAlsoClaiming80UForSelf) {
    return {
      claimType,
      severity,
      isDeductionAllowed: false,
      statutoryDeductionAmount: 0,
      form10IAStatus: hasValidForm10IA ? "VALID" : "MISSING_OR_EXPIRED",
      doubleClaimConflictDetected: true,
      disqualificationReason:
        "Proviso to Section 80DD(1): Deduction is denied because the dependent has already claimed deduction under Section 80U in their individual return.",
      statutoryNotes: ["Duplicate claims for the same individual under 80DD and 80U are illegal."],
    };
  }

  // Form 10-IA verification
  if (!hasValidForm10IA) {
    return {
      claimType,
      severity,
      isDeductionAllowed: false,
      statutoryDeductionAmount: 0,
      form10IAStatus: "MISSING_OR_EXPIRED",
      doubleClaimConflictDetected: false,
      disqualificationReason:
        "Valid medical certificate in Form 10-IA from a designated government medical authority is mandatory under Rule 11A.",
      statutoryNotes: ["Obtain Form 10-IA signed by Chief Medical Officer or Civil Surgeon."],
    };
  }

  // Severity evaluation
  if (severity === "MILD_UNDER_40") {
    return {
      claimType,
      severity,
      isDeductionAllowed: false,
      statutoryDeductionAmount: 0,
      form10IAStatus: "VALID",
      doubleClaimConflictDetected: false,
      disqualificationReason: "Disability percentage is under 40%. Statutory threshold requires at least 40% disability.",
      statutoryNotes: ["Disability must be >= 40% certified under Persons with Disabilities Act."],
    };
  }

  let deduction = 0;
  if (severity === "DISABILITY_40_TO_79") {
    deduction = SEC_80_FLAT_DISABILITY_DEDUCTION; // ₹75,000
    statutoryNotes.push(
      "Eligible for flat statutory deduction of ₹75,000 regardless of actual medical expenditure."
    );
  } else if (severity === "SEVERE_DISABILITY_80_PLUS") {
    deduction = SEC_80_FLAT_SEVERE_DISABILITY_DEDUCTION; // ₹1,25,000
    statutoryNotes.push(
      "Eligible for enhanced flat severe disability deduction of ₹1,25,000 (disability ≥ 80%)."
    );
  }

  if (claimType === "SECTION_80U_SELF") {
    statutoryNotes.push("Deduction claimed in assessee's own return under Section 80U.");
  } else {
    statutoryNotes.push("Deduction claimed by caregiver under Section 80DD for dependent maintenance.");
  }

  return {
    claimType,
    severity,
    isDeductionAllowed: true,
    statutoryDeductionAmount: deduction,
    form10IAStatus: "VALID",
    doubleClaimConflictDetected: false,
    statutoryNotes,
  };
}

