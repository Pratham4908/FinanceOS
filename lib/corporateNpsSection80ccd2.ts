export type TaxRegimeType = 'NEW_TAX_REGIME_BUDGET_2024' | 'OLD_TAX_REGIME';
export type SectorType = 'PRIVATE_SECTOR' | 'GOVERNMENT_SECTOR';

export interface CorporateNpsInput {
  annualBasicPlusDaInr: number; // e.g. ₹18,00,000
  taxRegime?: TaxRegimeType;
  sector?: SectorType;
  otherEmployerContributionsPfSuperannuationInr?: number; // For Section 17(2)(vii) ₹7.5L cap
  taxSlabRatePct?: number; // e.g. 30%
}

export interface CorporateNpsReport {
  annualBasicSalaryInr: number;
  eligibleContributionPercentagePct: number; // 14% for New Regime / Govt, 10% for Old Regime Private
  maxEmployerContributionInr: number;
  section17_2_viiCombinedLimitInr: number; // ₹7,50,000
  taxablePerquisiteExcessInr: number; // Excess above ₹7.5L
  netTaxDeductibleNpsAmountInr: number;
  annualTaxSavedInr: number;
  effectiveReductionInTaxableSalaryInr: number;
  statutoryAdvisory: string;
}

export const SEC_17_2_VII_CAP_INR = 750000;

/**
 * Calculates Section 80CCD(2) Corporate NPS employer contribution tax deduction,
 * incorporating Budget 2024 14% limit under New Tax Regime and Section 17(2)(vii) perquisite caps.
 */
export function calculateCorporateNps(input: CorporateNpsInput): CorporateNpsReport {
  const basic = Math.max(100000, input.annualBasicPlusDaInr);
  const regime = input.taxRegime ?? 'NEW_TAX_REGIME_BUDGET_2024';
  const sector = input.sector ?? 'PRIVATE_SECTOR';
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const otherPf = Math.max(0, input.otherEmployerContributionsPfSuperannuationInr ?? 0);

  // Determine percentage: 14% for Govt or New Regime (Budget 2024), 10% for Private Old Regime
  let pct = 10;
  if (sector === 'GOVERNMENT_SECTOR' || regime === 'NEW_TAX_REGIME_BUDGET_2024') {
    pct = 14;
  }

  const contr = Math.round(basic * (pct / 100));
  const totalCombined = contr + otherPf;
  const perquisiteExcess = Math.max(0, totalCombined - SEC_17_2_VII_CAP_INR);
  const netDeductible = Math.max(0, contr - perquisiteExcess);
  const taxSaved = Math.round(netDeductible * slabRate);

  return {
    annualBasicSalaryInr: basic,
    eligibleContributionPercentagePct: pct,
    maxEmployerContributionInr: contr,
    section17_2_viiCombinedLimitInr: SEC_17_2_VII_CAP_INR,
    taxablePerquisiteExcessInr: perquisiteExcess,
    netTaxDeductibleNpsAmountInr: netDeductible,
    annualTaxSavedInr: taxSaved,
    effectiveReductionInTaxableSalaryInr: netDeductible,
    statutoryAdvisory: `Section 80CCD(2) deduction: Employer deposits ₹${contr.toLocaleString('en-IN')} (${pct}% of basic) directly into your NPS, slashing taxable salary and saving ₹${taxSaved.toLocaleString('en-IN')} in tax over & above Section 80C!`,
  };
}
