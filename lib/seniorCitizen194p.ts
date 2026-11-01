export interface Section194pInput {
  ageYears: number; // Must be >= 75
  isResidentOfIndia: boolean;
  annualPensionIncomeInr: number;
  annualBankInterestIncomeInr: number; // From same specified bank
  hasOtherIncomeSources: boolean; // Business, capital gains, rental - must be false
  hasDifferentBankInterest: boolean; // Must be false (interest only from pension bank)
  eligibleDeductions80cTo80uInr?: number; // e.g. 80D, 80TTB
}

export interface Section194pReport {
  isEligibleFor194pItrExemption: boolean;
  disqualificationReason?: string;
  totalGrossIncomeInr: number;
  standardDeductionInr: number; // ₹50,000 for pension
  section80TtbDeductionInr: number; // ₹50,000 for senior citizen bank interest
  netTaxableIncomeInr: number;
  calculatedTaxDueInr: number;
  rebate87aInr: number;
  mandatoryBankTdsInr: number;
  form12BbaDeclarationRequired: boolean;
  complianceVerdict: string;
}

export const SECTION_194P_MIN_AGE = 75;
export const PENSION_STANDARD_DEDUCTION_INR = 50000;
export const SEC_80TTB_INTEREST_DEDUCTION_INR = 50000;

/**
 * Validates Section 194P statutory criteria for senior citizens aged 75+
 * to claim complete exemption from filing annual Income Tax Returns (ITR).
 */
export function evaluateSection194pExemption(input: Section194pInput): Section194pReport {
  const isAgeValid = input.ageYears >= SECTION_194P_MIN_AGE;
  const isResident = input.isResidentOfIndia;
  const noOtherSources = !input.hasOtherIncomeSources;
  const sameBankOnly = !input.hasDifferentBankInterest;

  const isEligible = isAgeValid && isResident && noOtherSources && sameBankOnly;

  let reason = "";
  if (!isAgeValid) reason = `Age is ${input.ageYears}. Section 194P requires minimum 75 years of age.`;
  else if (!isResident) reason = 'Section 194P is strictly restricted to Indian tax residents.';
  else if (!noOtherSources) reason = 'Has outside income (Capital gains / House Property / Business). Section 194P is strictly limited to pension and bank interest.';
  else if (!sameBankOnly) reason = 'Has interest from accounts outside the specified pension bank.';

  const pension = Math.max(0, input.annualPensionIncomeInr);
  const interest = Math.max(0, input.annualBankInterestIncomeInr);
  const gross = pension + interest;

  const stdDed = Math.min(PENSION_STANDARD_DEDUCTION_INR, pension);
  const ttbDed = Math.min(SEC_80TTB_INTEREST_DEDUCTION_INR, interest);
  const otherDeds = Math.max(0, input.eligibleDeductions80cTo80uInr ?? 0);

  const totalDeductions = stdDed + ttbDed + otherDeds;
  const netTaxable = Math.max(0, gross - totalDeductions);

  // Compute senior citizen slab tax (Old / New regime base)
  let rawTax = 0;
  if (netTaxable > 1000000) {
    rawTax = 110000 + (netTaxable - 1000000) * 0.30;
  } else if (netTaxable > 500000) {
    rawTax = 10000 + (netTaxable - 500000) * 0.20;
  } else if (netTaxable > 300000) {
    rawTax = (netTaxable - 300000) * 0.05;
  }

  // Section 87A rebate if taxable income <= 5L (Old) / 7L (New)
  const rebate = netTaxable <= 500000 ? rawTax : 0;
  const taxAfterRebate = rawTax - rebate;
  const finalTaxWithCess = Math.round(taxAfterRebate * 1.04);

  return {
    isEligibleFor194pItrExemption: isEligible,
    disqualificationReason: isEligible ? undefined : reason,
    totalGrossIncomeInr: gross,
    standardDeductionInr: stdDed,
    section80TtbDeductionInr: ttbDed,
    netTaxableIncomeInr: netTaxable,
    calculatedTaxDueInr: finalTaxWithCess,
    rebate87aInr: Math.round(rebate * 1.04),
    mandatoryBankTdsInr: finalTaxWithCess,
    form12BbaDeclarationRequired: isEligible,
    complianceVerdict: isEligible
      ? `100% EXEMPT FROM FILING ITR! Submit Form 12BBA to your pension bank branch. Bank will deduct TDS of ₹${finalTaxWithCess.toLocaleString('en-IN')} and you have ZERO return filing liability under Section 139.`
      : `DISQUALIFIED: ${reason} Taxpayer must file ITR under normal Section 139 provisions.`,
  };
}
