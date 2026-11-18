/**
 * Feature 361: Section 194-LD Foreign Portfolio Investors (FPI/FII) Concessional Rupee Bond TDS
 *
 * Statutory References:
 * - Section 194LD of the Income-tax Act, 1961.
 * - Section 115AD(1)(a) (Taxation of income of Foreign Institutional Investors from securities).
 * - Reserve Bank of India & SEBI FPI Debt Regulations.
 *
 * Key Statutory Rules:
 * 1. Scope: Interest payable to a Foreign Institutional Investor (FII) or Qualified Foreign Investor (QFI) / FPI.
 * 2. Eligible Sovereign & Corporate Debt:
 *    (a) Rupee-denominated bonds of an Indian company, or
 *    (b) Government Securities (Central G-Secs, State Development Loans, Sovereign Green Bonds), or
 *    (c) Units of a business trust (REIT/InvIT debt securities).
 * 3. 5% Concessional Withholding Rate:
 *    - Withholding is levied at a concessional base rate of 5.0% (+ 4% Health & Education Cess = 5.20%).
 * 4. Anti-Arbitrage Comparison:
 *    - Saves foreign portfolio funds from the standard 20% non-resident debt withholding rate under Section 115A/115AD.
 */

export type FpiDebtCategory =
  | 'GOVERNMENT_SECURITIES_GSEC_OR_SDL'
  | 'RUPEE_DENOMINATED_CORPORATE_BONDS'
  | 'MUNICIPAL_BONDS_OR_BUSINESS_TRUST_DEBT';

export interface Section194ldInput {
  isPayeeRegisteredFpiOrFii: boolean;
  debtInstrumentCategory: FpiDebtCategory;
  grossInterestPayableInInr: number;
  payeeHasValidTaxResidencyCertificateOrPan: boolean;
  applicableSurchargePercent?: number; // e.g. 0% or 5%
}

export interface Section194ldResult {
  isEligibleForSection194ld: boolean;
  disqualificationReason?: string;
  grossInterestAmount: number;
  statutoryBaseRatePercent: number; // 5.0% (or 20% if ineligible)
  cessRatePercent: number; // 4.0%
  effectiveTdsRatePercent: number; // 5.20%
  totalTdsDeductible: number;
  netInterestDisbursedToFpi: number;
  taxSavedVersus20PercentDefaultRate: number;
  notes: string[];
}

export const SECTION_194LD_BASE_RATE = 5.0; // 5.0%

export function calculateSection194ldFiiWithholding(
  input: Section194ldInput,
): Section194ldResult {
  const notes: string[] = [];
  const interest = Math.max(0, input.grossInterestPayableInInr);
  const surcharge = (input.applicableSurchargePercent || 0) / 100;

  // Rule 1: Payee must be registered FPI / FII
  if (!input.isPayeeRegisteredFpiOrFii) {
    const defaultRate = 20.0 * 1.04; // 20.8%
    const defaultTds = interest * (defaultRate / 100);
    return {
      isEligibleForSection194ld: false,
      disqualificationReason:
        'Payee is not a registered FPI/FII under SEBI regulations. Standard 20% non-resident rate applies under Section 115A.',
      grossInterestAmount: interest,
      statutoryBaseRatePercent: 20.0,
      cessRatePercent: 4.0,
      effectiveTdsRatePercent: defaultRate,
      totalTdsDeductible: Math.round(defaultTds),
      netInterestDisbursedToFpi: Math.round(interest - defaultTds),
      taxSavedVersus20PercentDefaultRate: 0,
      notes: ['Ineligible payee: Non-FPI status.'],
    };
  }

  // Eligible FPI rate calculation
  const baseRate = SECTION_194LD_BASE_RATE;
  const rateWithSurcharge = baseRate * (1 + surcharge);
  const effectiveRate = rateWithSurcharge * 1.04; // 4% cess

  const totalTds = (interest * effectiveRate) / 100;
  const netDisbursed = interest - totalTds;

  // Standard 20.8% comparison
  const standardTds = interest * 0.208;
  const taxSaved = standardTds - totalTds;

  notes.push(
    `Section 194-LD Concessional 5% TDS Active: Effective rate ${effectiveRate.toFixed(2)}% on ₹${interest.toLocaleString('en-IN')} interest.`,
  );
  notes.push(
    `FPI Sovereign Inflow Shield: Saved ₹${Math.round(taxSaved).toLocaleString('en-IN')} vs 20% non-resident default.`,
  );

  return {
    isEligibleForSection194ld: true,
    grossInterestAmount: interest,
    statutoryBaseRatePercent: baseRate,
    cessRatePercent: 4.0,
    effectiveTdsRatePercent: parseFloat(effectiveRate.toFixed(2)),
    totalTdsDeductible: Math.round(totalTds),
    netInterestDisbursedToFpi: Math.round(netDisbursed),
    taxSavedVersus20PercentDefaultRate: Math.round(taxSaved),
    notes,
  };
}
