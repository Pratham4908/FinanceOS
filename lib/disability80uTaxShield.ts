export interface DisabilityTaxInput {
  claimedUnder: "80U_Self" | "80DD_Dependent";
  disabilityLevel: "normal_40_to_79_pct" | "severe_80_pct_or_more";
  taxSlabRatePct?: number; // 30% slab (+ 4% cess = 31.2%)
}

export interface DisabilityTaxReport {
  claimedUnder: "80U_Self" | "80DD_Dependent";
  disabilityPercentageRange: string;
  flatStatutoryDeductionInr: number; // ₹75,000 or ₹1,25,000
  annualDirectTaxSavedInr: number;
  isFlatDeductionIndependentOfSpend: boolean;
  medicalCertificateForm: string; // Form 10-IA
  advisoryText: string;
}

export const DISABILITY_NORMAL_CAP = 75000; // ₹75,000 for disability >= 40% and < 80%
export const DISABILITY_SEVERE_CAP = 125000; // ₹1,25,000 for severe disability >= 80%

/**
 * Calculates Section 80U (Self) and Section 80DD (Dependent) Flat Disability Tax Deductions.
 * Both sections provide a fixed FLAT deduction irrespective of actual expenditure.
 */
export function calculateDisabilityTaxShield(input: DisabilityTaxInput): DisabilityTaxReport {
  const isSevere = input.disabilityLevel === "severe_80_pct_or_more";
  const deduction = isSevere ? DISABILITY_SEVERE_CAP : DISABILITY_NORMAL_CAP;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const taxSaved = Math.round(deduction * slabRate);

  const rangeText = isSevere ? "80% or higher (Severe Disability)" : "40% to 79% (Standard Disability)";
  const sectionName = input.claimedUnder === "80U_Self" ? "Section 80U (Resident with Disability)" : "Section 80DD (Maintenance of Dependent with Disability)";

  return {
    claimedUnder: input.claimedUnder,
    disabilityPercentageRange: rangeText,
    flatStatutoryDeductionInr: deduction,
    annualDirectTaxSavedInr: taxSaved,
    isFlatDeductionIndependentOfSpend: true,
    medicalCertificateForm: "Form 10-IA issued by a certified Government Medical Authority / Neurologist.",
    advisoryText: `Under ${sectionName}, you are entitled to a flat deduction of ₹${deduction.toLocaleString("en-IN")} directly from gross total income regardless of actual medical bills.`,
  };
}

