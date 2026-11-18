/**
 * Feature 357: Section 194-LBC Securitisation Trust Income Distribution TDS Sentinel
 *
 * Statutory References:
 * - Section 194LBC of the Income-tax Act, 1961.
 * - Section 115TCA (Tax on income from Securitisation Trusts & Pass-Through Certificates - PTCs).
 * - Reserve Bank of India (Securitisation of Standard Assets) Directions.
 *
 * Key Statutory Rules:
 * 1. Scope: Any income payable by a securitisation trust to an investor in respect of an investment in the trust.
 * 2. Statutory Withholding Hierarchy:
 *    (a) Resident Individual or Hindu Undivided Family (HUF): 25% TDS.
 *    (b) Resident Domestic Company or Firm: 30% TDS.
 *    (c) Non-Resident Non-Corporate: 30% TDS (+ 4% Cess = 31.2%).
 *    (d) Foreign Company: 40% TDS (+ 4% Cess = 41.6%).
 * 3. Zero Threshold Sentinel:
 *    - Section 194LBC does not provide any de minimis threshold; withholding is mandatory from the first rupee.
 * 4. Pass-Through Taxation:
 *    - Income is taxable in the hands of the investor in the same nature and proportion as if directly earned.
 */

export type InvestorEntityType =
  | 'RESIDENT_INDIVIDUAL_OR_HUF'
  | 'RESIDENT_COMPANY_OR_FIRM'
  | 'NON_RESIDENT_INDIVIDUAL'
  | 'FOREIGN_COMPANY';

export interface Section194lbcInput {
  investorType: InvestorEntityType;
  grossDistributionAmount: number;
  investorHasValidPan: boolean;
}

export interface Section194lbcResult {
  isTdsMandatory: boolean;
  grossDistribution: number;
  baseTdsRatePercent: number; // 25%, 30%, 40%
  cessRatePercent: number; // 4% for non-residents
  effectiveWithholdingRatePercent: number;
  tdsDeductible: number;
  netDistributionDisbursed: number;
  statutoryWithholdingForm: 'FORM_26Q' | 'FORM_27Q';
  notes: string[];
}

export function calculateSection194lbcWithholding(input: Section194lbcInput): Section194lbcResult {
  const notes: string[] = [];
  const gross = Math.max(0, input.grossDistributionAmount);

  let baseRate = 25.0;
  let cess = 0.0;
  let form: 'FORM_26Q' | 'FORM_27Q' = 'FORM_26Q';

  switch (input.investorType) {
    case 'RESIDENT_INDIVIDUAL_OR_HUF':
      baseRate = 25.0;
      form = 'FORM_26Q';
      notes.push('Resident Individual/HUF: 25.0% statutory TDS under Section 194LBC(1)(a).');
      break;
    case 'RESIDENT_COMPANY_OR_FIRM':
      baseRate = 30.0;
      form = 'FORM_26Q';
      notes.push('Resident Corporate/Firm: 30.0% statutory TDS under Section 194LBC(1)(b).');
      break;
    case 'NON_RESIDENT_INDIVIDUAL':
      baseRate = 30.0;
      cess = 4.0;
      form = 'FORM_27Q';
      notes.push('Non-Resident Non-Corporate: 30.0% base TDS + 4% cess under Section 194LBC(2).');
      break;
    case 'FOREIGN_COMPANY':
      baseRate = 40.0;
      cess = 4.0;
      form = 'FORM_27Q';
      notes.push('Foreign Company: 40.0% base TDS + 4% cess under Section 194LBC(2).');
      break;
  }

  const effectiveRate = baseRate * (1 + cess / 100);
  const tds = (gross * effectiveRate) / 100;
  const netDisbursed = gross - tds;

  notes.push('Pass-Through Certificate (PTC) distribution: Mandatory withholding with zero threshold floor.');

  return {
    isTdsMandatory: true,
    grossDistribution: gross,
    baseTdsRatePercent: baseRate,
    cessRatePercent: cess,
    effectiveWithholdingRatePercent: parseFloat(effectiveRate.toFixed(2)),
    tdsDeductible: Math.round(tds),
    netDistributionDisbursed: Math.round(netDisbursed),
    statutoryWithholdingForm: form,
    notes,
  };
}
