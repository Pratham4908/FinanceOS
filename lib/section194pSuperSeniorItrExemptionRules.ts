/**
 * Feature 340: Section 194-P Super Senior Citizen (Age 75+) ITR Filing Exemption Engine
 *
 * Statutory References:
 * - Section 194-P of the Income-tax Act, 1961 (inserted by Finance Act, 2021).
 * - Section 139(1) Proviso (Exemption from filing ITR for individuals covered under 194-P).
 * - Income-tax Rule 26D & Form 12BBA (Declaration by Specified Senior Citizen to Bank).
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee:
 *    - Resident individual who is of the age of 75 years or more at any time during the FY.
 * 2. Qualified Income Sources:
 *    - Pension income, AND
 *    - Interest income from any account maintained in the SAME specified bank in which the
 *      pension is received.
 * 3. Strict Exclusion:
 *    - If the senior citizen has ANY other income (rental income from house property, capital
 *      gains, business/profession, or interest from another bank), Section 194-P is INAPPLICABLE
 *      and standard ITR filing under Section 139 is mandatory.
 * 4. Declaration in Form 12BBA:
 *    - Must furnish Form 12BBA to the specified bank containing details of Section 80C, 80D,
 *      80TTB deductions and tax regime option.
 * 5. Bank Withholding & ITR Immunity:
 *    - Bank computes net taxable income after Chapter VI-A deductions & Section 87A rebate.
 *    - Bank deducts TDS. The senior citizen is legally EXEMPT from filing ITR!
 */

export interface Section194pInput {
  ageYears: number; // Must be >= 75
  isResident: boolean;
  hasPensionIncome: boolean;
  pensionAmount: number;
  interestIncomeFromSameBank: number;
  hasOtherIncomeHeads: boolean; // Rental, capital gains, interest from other banks
  hasSubmittedForm12Bba: boolean;
  chapter6aDeductionsClaimed: number; // 80C, 80D, 80TTB
}

export interface Section194pResult {
  isExemptFromFilingItr: boolean;
  disqualificationReason?: string;
  grossPensionAndInterest: number;
  standardDeductionPension: number; // ₹50,000 standard deduction
  chapter6aDeductionsAllowed: number;
  netTaxableIncomeComputedByBank: number;
  taxPayableAfter87aRebate: number;
  tdsDeductibleByBank: number;
  notes: string[];
}

export function calculateSection194pStatus(input: Section194pInput): Section194pResult {
  const notes: string[] = [];
  const gross = Math.max(0, input.pensionAmount) + Math.max(0, input.interestIncomeFromSameBank);

  // Rule 1: Age >= 75 years and resident
  if (input.ageYears < 75 || !input.isResident) {
    return {
      isExemptFromFilingItr: false,
      disqualificationReason: `Taxpayer is ${input.ageYears} years old / ${input.isResident ? 'Resident' : 'Non-Resident'}. Section 194-P strictly requires resident individuals age 75 or above.`,
      grossPensionAndInterest: gross,
      standardDeductionPension: 0,
      chapter6aDeductionsAllowed: 0,
      netTaxableIncomeComputedByBank: gross,
      taxPayableAfter87aRebate: 0,
      tdsDeductibleByBank: 0,
      notes: ['Failed age/residency statutory requirement.'],
    };
  }

  // Rule 2: Cannot have other income heads
  if (input.hasOtherIncomeHeads) {
    return {
      isExemptFromFilingItr: false,
      disqualificationReason:
        'Taxpayer has other income sources (e.g. house property, capital gains, or other bank interest). Section 194-P is restricted exclusively to pension & interest from the same specified bank.',
      grossPensionAndInterest: gross,
      standardDeductionPension: 0,
      chapter6aDeductionsAllowed: 0,
      netTaxableIncomeComputedByBank: gross,
      taxPayableAfter87aRebate: 0,
      tdsDeductibleByBank: 0,
      notes: ['Disqualified due to outside income heads; mandatory ITR filing under Section 139.'],
    };
  }

  // Rule 3: Form 12BBA submission
  if (!input.hasSubmittedForm12Bba) {
    return {
      isExemptFromFilingItr: false,
      disqualificationReason:
        'Mandatory Form 12BBA declaration has not been submitted to the specified pension bank.',
      grossPensionAndInterest: gross,
      standardDeductionPension: 0,
      chapter6aDeductionsAllowed: 0,
      netTaxableIncomeComputedByBank: gross,
      taxPayableAfter87aRebate: 0,
      tdsDeductibleByBank: 0,
      notes: ['Missing Form 12BBA declaration.'],
    };
  }

  // Step 1: Standard deduction of ₹50,000 on pension
  const stdDeduction = input.pensionAmount > 0 ? Math.min(50000, input.pensionAmount) : 0;
  const incomeAfterStd = Math.max(0, gross - stdDeduction);

  // Step 2: Chapter VI-A deductions
  const deductionsAllowed = Math.min(incomeAfterStd, Math.max(0, input.chapter6aDeductionsClaimed));
  const netTaxableIncome = Math.max(0, incomeAfterStd - deductionsAllowed);

  // Step 3: Tax calculation for super senior citizen (Basic exemption limit ₹5,00,000 under old regime)
  let rawTax = 0;
  if (netTaxableIncome > 1000000) {
    rawTax = 100000 + (netTaxableIncome - 1000000) * 0.3;
  } else if (netTaxableIncome > 500000) {
    rawTax = (netTaxableIncome - 500000) * 0.2;
  }

  // Section 87A rebate: if taxable income <= ₹5,00,000, tax is ₹0
  if (netTaxableIncome <= 500000) {
    rawTax = 0;
  }

  const taxPayable = Math.round(rawTax * 1.04); // 4% cess
  const tdsDeductibleByBank = taxPayable;

  notes.push('Section 194-P applied: Taxpayer is 100% EXEMPT from filing Income Tax Return under Section 139!');
  notes.push('Specified bank automatically handles tax computation, deductions, and withholding.');
  notes.push(`Standard Deduction of ₹${stdDeduction.toLocaleString('en-IN')} applied on pension.`);

  return {
    isExemptFromFilingItr: true,
    grossPensionAndInterest: gross,
    standardDeductionPension: stdDeduction,
    chapter6aDeductionsAllowed: deductionsAllowed,
    netTaxableIncomeComputedByBank: netTaxableIncome,
    taxPayableAfter87aRebate: taxPayable,
    tdsDeductibleByBank,
    notes,
  };
}
