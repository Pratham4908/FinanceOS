/**
 * Feature 199: Section 80U Disability Tax Deductions (₹75k / ₹1.25 Lakhs) vs Section 80DD Matrix
 * Reference: Section 80U, Section 80DD, Form 10-IA, Rights of Persons with Disabilities Act 2016.
 */

export type DisabilitySeverity = "MILD_UNDER_40" | "DISABILITY_40_TO_79" | "SEVERE_80_AND_ABOVE";
export type DisabilityClaimType = "SELF_SECTION_80U" | "DEPENDENT_SECTION_80DD";

export interface DisabilityDeductionInput {
  claimType: DisabilityClaimType;
  severity: DisabilitySeverity;
  hasForm10iaCertificate: boolean;
  actualMedicalExpenseIncurred?: number; // Irrelevant for 80U/80DD (flat statutory deduction!)
  isAlsoClaiming80ddForSamePerson: boolean; // Prohibition: cannot double-dip 80U + 80DD for same person
}

export interface DisabilityDeductionResult {
  isDeductionAllowed: boolean;
  applicableSection: "SECTION_80U" | "SECTION_80DD" | "NONE";
  statutoryFlatDeduction: number; // Flat ₹75,000 or ₹1,25,000
  taxSavedAt30Pct: number;
  isFlatDeductionIrrespectiveOfExpenses: boolean; // True! Unlike 80DDB, 80U/80DD are flat statutory deductions
  conflictDetected: boolean;
  complianceGuidance: string;
}

export function evaluateDisabilityTaxDeduction(
  input: DisabilityDeductionInput
): DisabilityDeductionResult {
  const {
    claimType,
    severity,
    hasForm10iaCertificate,
    isAlsoClaiming80ddForSamePerson,
  } = input;

  // Rule 1: Disability must be at least 40% to qualify under law
  if (severity === "MILD_UNDER_40") {
    return {
      isDeductionAllowed: false,
      applicableSection: "NONE",
      statutoryFlatDeduction: 0,
      taxSavedAt30Pct: 0,
      isFlatDeductionIrrespectiveOfExpenses: false,
      conflictDetected: false,
      complianceGuidance:
        "Disability level under 40% is not eligible for tax deductions under Section 80U or Section 80DD.",
    };
  }

  // Rule 2: Valid medical certificate in Form 10-IA from a government medical board / specialist is mandatory
  if (!hasForm10iaCertificate) {
    return {
      isDeductionAllowed: false,
      applicableSection: "NONE",
      statutoryFlatDeduction: 0,
      taxSavedAt30Pct: 0,
      isFlatDeductionIrrespectiveOfExpenses: false,
      conflictDetected: false,
      complianceGuidance:
        "Disability certificate in Form 10-IA signed by authorized government specialist is mandatory.",
    };
  }

  // Rule 3: Anti-Double-Dipping Shield: The same disabled individual cannot be claimed under both 80U and 80DD
  if (isAlsoClaiming80ddForSamePerson && claimType === "SELF_SECTION_80U") {
    return {
      isDeductionAllowed: false,
      applicableSection: "NONE",
      statutoryFlatDeduction: 0,
      taxSavedAt30Pct: 0,
      isFlatDeductionIrrespectiveOfExpenses: false,
      conflictDetected: true,
      complianceGuidance:
        "Conflict: If an individual claims Section 80U for themselves, no family member can claim Section 80DD for that same individual in the same assessment year.",
    };
  }

  // Slabs:
  // 40% to 79% (Regular disability): ₹75,000 flat
  // 80% and above (Severe disability): ₹1,25,000 flat
  const flatDeduction = severity === "SEVERE_80_AND_ABOVE" ? 125000 : 75000;
  const section = claimType === "SELF_SECTION_80U" ? "SECTION_80U" : "SECTION_80DD";
  const taxSaved = Math.round(flatDeduction * 0.312); // ~31.2% with cess

  return {
    isDeductionAllowed: true,
    applicableSection: section,
    statutoryFlatDeduction: flatDeduction,
    taxSavedAt30Pct: taxSaved,
    isFlatDeductionIrrespectiveOfExpenses: true,
    conflictDetected: false,
    complianceGuidance: `Flat statutory deduction of ₹${flatDeduction.toLocaleString()} approved under ${section}. Note: No bills or expense proof required; deduction is fixed by statute.`,
  };
}
