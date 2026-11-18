/**
 * Feature 339: Senior Citizen Reverse Mortgage Scheme (Section 10(43)) Tax Exemption & Annuity Sentinel
 *
 * Statutory References:
 * - Section 10(43) of the Income-tax Act, 1961 (100% Tax Exemption on Reverse Mortgage Loan Receipts).
 * - Section 47(xvi) of the Income-tax Act, 1961 (Reverse Mortgage Not Treated as a Transfer).
 * - Reverse Mortgage Scheme, 2008 (Notification S.O. 2310(E) dated 30.09.2008).
 *
 * Key Statutory Rules:
 * 1. Scope: Periodic payouts (monthly/quarterly) or lump sum advances received by a senior citizen
 *    from an approved bank/housing finance institution against mortgaged residential property.
 * 2. 100% Tax Exemption (Section 10(43)): All reverse mortgage receipts are legally treated as loan
 *    disbursements, hence 100% TAX-FREE and excluded from Gross Total Income.
 * 3. Zero Capital Gains on Mortgage (Section 47(xvi)): Creating a reverse mortgage on the home is
 *    NOT regarded as a transfer. No capital gains tax arises during the lifetime of the senior citizen.
 * 4. Senior Citizen Age Test: Borrower must be age >= 60 (if joint, spouse must be >= 55).
 * 5. Settlement / Sale on Demise:
 *    - Bank does not evict surviving spouse during their lifetime.
 *    - On demise of both spouses, heirs can repay the loan with accumulated interest to redeem the house.
 *    - If bank sells the property, capital gains tax is computed in the year of sale on the net proceeds.
 */

export interface ReverseMortgageInput {
  borrowerAge: number;
  spouseAge?: number;
  isResidentialSelfOccupiedProperty: boolean;
  propertyFairMarketValue: number;
  monthlyDisbursementAmount: number;
  tenureYears: number; // e.g. 15 or 20 years
  lumpSumMedicalAdvanceTaken: number;
}

export interface ReverseMortgageResult {
  isEligible: boolean;
  disqualificationReason?: string;
  monthlyInstallmentTaxFree: number;
  lumpSumAdvanceTaxFree: number;
  annualTaxFreeCashflow: number;
  lifetimeDisbursementProjected: number;
  taxableIncomeAmount: number; // Always ₹0 under Section 10(43)
  capitalGainsLiabilityDuringLifetime: number; // Always ₹0 under Section 47(xvi)
  notes: string[];
}

export function calculateReverseMortgageTaxStatus(
  input: ReverseMortgageInput,
): ReverseMortgageResult {
  const notes: string[] = [];

  // Rule 1: Age eligibility (Borrower >= 60; spouse >= 55 if joint)
  if (input.borrowerAge < 60) {
    return {
      isEligible: false,
      disqualificationReason: `Borrower age is ${input.borrowerAge} years. Reverse Mortgage Scheme, 2008 requires minimum age of 60 years.`,
      monthlyInstallmentTaxFree: 0,
      lumpSumAdvanceTaxFree: 0,
      annualTaxFreeCashflow: 0,
      lifetimeDisbursementProjected: 0,
      taxableIncomeAmount: 0,
      capitalGainsLiabilityDuringLifetime: 0,
      notes: ['Failed minimum senior citizen age test.'],
    };
  }

  if (input.spouseAge && input.spouseAge < 55) {
    return {
      isEligible: false,
      disqualificationReason: `Spouse age is ${input.spouseAge} years. Reverse Mortgage Scheme requires spouse to be at least 55 years old in joint applications.`,
      monthlyInstallmentTaxFree: 0,
      lumpSumAdvanceTaxFree: 0,
      annualTaxFreeCashflow: 0,
      lifetimeDisbursementProjected: 0,
      taxableIncomeAmount: 0,
      capitalGainsLiabilityDuringLifetime: 0,
      notes: ['Spouse under minimum 55 years age threshold.'],
    };
  }

  // Rule 2: Property must be residential
  if (!input.isResidentialSelfOccupiedProperty) {
    return {
      isEligible: false,
      disqualificationReason:
        'Reverse Mortgage is strictly restricted to self-occupied residential property owned by the senior citizen. Commercial properties are disqualified.',
      monthlyInstallmentTaxFree: 0,
      lumpSumAdvanceTaxFree: 0,
      annualTaxFreeCashflow: 0,
      lifetimeDisbursementProjected: 0,
      taxableIncomeAmount: 0,
      capitalGainsLiabilityDuringLifetime: 0,
      notes: ['Non-residential / non-self-occupied property.'],
    };
  }

  const monthly = Math.max(0, input.monthlyDisbursementAmount);
  const lumpSum = Math.max(0, input.lumpSumMedicalAdvanceTaken);
  const annual = monthly * 12;
  const lifetime = annual * Math.max(1, input.tenureYears) + lumpSum;

  notes.push('Section 10(43): 100% Tax-Free Loan Receipts (Monthly annuity & lump sum).');
  notes.push('Section 47(xvi): Zero capital gains tax on mortgaging property to bank.');
  notes.push('Right of Residence: Senior citizen and spouse have lifetime occupancy rights.');

  return {
    isEligible: true,
    monthlyInstallmentTaxFree: monthly,
    lumpSumAdvanceTaxFree: lumpSum,
    annualTaxFreeCashflow: annual,
    lifetimeDisbursementProjected: lifetime,
    taxableIncomeAmount: 0,
    capitalGainsLiabilityDuringLifetime: 0,
    notes,
  };
}
