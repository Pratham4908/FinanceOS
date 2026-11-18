/**
 * Feature 352: Section 80U Resident Individual with Disability (₹75,000 / ₹1,25,000 Flat Deduction)
 *
 * Statutory References:
 * - Section 80U of the Income-tax Act, 1961.
 * - Income-tax Rule 11A (Medical Authority & Form 10-IA Certification).
 * - Rights of Persons with Disabilities Act, 2016.
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee:
 *    - Resident individual who is certified by a prescribed medical authority to be a person with disability.
 * 2. Flat Statutory Quantum (Independent of Actual Expenditure):
 *    - Person with Disability (Disability percentage >= 40% and < 80%): Flat ₹75,000 deduction.
 *    - Person with Severe Disability (Disability percentage >= 80%): Flat ₹1,25,000 deduction.
 * 3. Crucial Anti-Double-Deduction Sentinel (80U vs 80DD):
 *    - If an individual claims Section 80U deduction in their own return, their family members (parents/spouse)
 *      are STATUTORILY BARRED from claiming dependent disability deduction under Section 80DD for the same person!
 * 4. Medical Certificate Mandate:
 *    - Must furnish Form 10-IA from a government hospital medical board or specialist.
 */

export type DisabilitySeverityTier =
  | 'NORMAL_DISABILITY_40_TO_79_PERCENT'
  | 'SEVERE_DISABILITY_80_PERCENT_PLUS'
  | 'BELOW_40_PERCENT_INELIGIBLE';

export interface Section80uInput {
  isResident: boolean;
  disabilityPercentage: number;
  hasValidMedicalCertificateForm10Ia: boolean;
  grossTotalIncome: number;
  isDependentClaimingSection80DdForSamePerson: boolean;
  marginalTaxBracketPercent: number; // e.g. 30%
}

export interface Section80uResult {
  isEligible: boolean;
  disqualificationReason?: string;
  disabilityCategory: DisabilitySeverityTier;
  statutoryDeductionAmount: number; // ₹75,000 or ₹1,25,000
  effectiveDeductionAllowed: number; // Capped by Gross Total Income
  annualTaxSaved: number;
  isDoubleDeductionConflictWith80Dd: boolean;
  notes: string[];
}

export const SECTION_80U_NORMAL_DEDUCTION = 75000; // ₹75k
export const SECTION_80U_SEVERE_DEDUCTION = 125000; // ₹1.25 Lakh

export function calculateSection80uDeduction(input: Section80uInput): Section80uResult {
  const notes: string[] = [];
  const gti = Math.max(0, input.grossTotalIncome);
  const taxRate = (input.marginalTaxBracketPercent || 30) / 100;

  // Rule 1: Residency
  if (!input.isResident) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80U is strictly restricted to resident individuals. Non-residents (NRIs) are statutorily ineligible.',
      disabilityCategory: 'BELOW_40_PERCENT_INELIGIBLE',
      statutoryDeductionAmount: 0,
      effectiveDeductionAllowed: 0,
      annualTaxSaved: 0,
      isDoubleDeductionConflictWith80Dd: false,
      notes: ['Non-resident assessee ineligible.'],
    };
  }

  // Rule 2: Form 10-IA certificate
  if (!input.hasValidMedicalCertificateForm10Ia) {
    return {
      isEligible: false,
      disqualificationReason:
        'Mandatory Form 10-IA medical certificate from a recognized government medical authority is missing.',
      disabilityCategory: 'BELOW_40_PERCENT_INELIGIBLE',
      statutoryDeductionAmount: 0,
      effectiveDeductionAllowed: 0,
      annualTaxSaved: 0,
      isDoubleDeductionConflictWith80Dd: false,
      notes: ['Form 10-IA medical certificate mandatory.'],
    };
  }

  // Rule 3: Anti-double-claim with Section 80DD
  if (input.isDependentClaimingSection80DdForSamePerson) {
    return {
      isEligible: false,
      disqualificationReason:
        'Double deduction conflict: A dependent/parent has already claimed Section 80DD for this person. Under Income-tax rules, 80U and 80DD cannot be claimed simultaneously for the same disabled individual.',
      disabilityCategory: 'BELOW_40_PERCENT_INELIGIBLE',
      statutoryDeductionAmount: 0,
      effectiveDeductionAllowed: 0,
      annualTaxSaved: 0,
      isDoubleDeductionConflictWith80Dd: true,
      notes: ['Conflict: Section 80DD already claimed by guardian.'],
    };
  }

  // Rule 4: Severity tier
  let tier: DisabilitySeverityTier = 'BELOW_40_PERCENT_INELIGIBLE';
  let deduction = 0;

  if (input.disabilityPercentage >= 80) {
    tier = 'SEVERE_DISABILITY_80_PERCENT_PLUS';
    deduction = SECTION_80U_SEVERE_DEDUCTION;
    notes.push(
      'Severe Disability Certified (>= 80%): Flat ₹1,25,000 statutory deduction under Section 80U.',
    );
  } else if (input.disabilityPercentage >= 40) {
    tier = 'NORMAL_DISABILITY_40_TO_79_PERCENT';
    deduction = SECTION_80U_NORMAL_DEDUCTION;
    notes.push(
      'Standard Disability Certified (40% - 79%): Flat ₹75,000 statutory deduction under Section 80U.',
    );
  } else {
    return {
      isEligible: false,
      disqualificationReason: `Certified disability of ${input.disabilityPercentage}% is below the statutory 40% threshold for Section 80U.`,
      disabilityCategory: 'BELOW_40_PERCENT_INELIGIBLE',
      statutoryDeductionAmount: 0,
      effectiveDeductionAllowed: 0,
      annualTaxSaved: 0,
      isDoubleDeductionConflictWith80Dd: false,
      notes: ['Disability percentage below 40% benchmark.'],
    };
  }

  // Chapter VI-A deductions cannot exceed Gross Total Income
  const effectiveDeduction = Math.min(deduction, gti);
  const taxSaved = effectiveDeduction * taxRate;

  notes.push('Statutory flat deduction granted without requirement of bills or medical receipts.');

  return {
    isEligible: true,
    disabilityCategory: tier,
    statutoryDeductionAmount: deduction,
    effectiveDeductionAllowed: effectiveDeduction,
    annualTaxSaved: Math.round(taxSaved),
    isDoubleDeductionConflictWith80Dd: false,
    notes,
  };
}
