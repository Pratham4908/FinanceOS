/**
 * Feature 354: Section 194-LC Foreign Currency Borrowings Concessional Withholding (5% vs 4% IFSC GIFT City)
 *
 * Statutory References:
 * - Section 194LC of the Income-tax Act, 1961.
 * - Section 115A(1)(a)(iiaa) / (iiab) (Special non-resident concessional tax rates).
 * - IFSC Authority (IFSCA) regulations on International Financial Services Centre debt listings.
 *
 * Key Statutory Rules:
 * 1. Scope: Interest payable by an Indian company or business trust to a non-resident or foreign company.
 * 2. Eligible Borrowing Instruments:
 *    (a) Foreign currency loans from approved overseas lenders, or
 *    (b) Long-term bonds / Infrastructure bonds issued overseas, or
 *    (c) Rupee-denominated bonds (Masala Bonds).
 * 3. Dual Concessional Statutory Rates:
 *    - Standard Overseas Debt / ECBs: 5% concessional TDS rate.
 *    - IFSC GIFT City Listed Debt: Slashed to 4% TDS rate if the bonds/securities are listed on a recognized
 *      stock exchange in an International Financial Services Centre (e.g., India INX, NSE IX at GIFT City).
 * 4. Regular Non-Resident Tax Shield:
 *    - Shields foreign lenders from standard 20% / 40% non-resident withholding rates under Section 115A.
 * 5. Surcharge and Health & Education Cess:
 *    - Statutory surcharge (if applicable) and mandatory 4% Health & Education Cess applied to base rate.
 */

export type BorrowingListingType =
  | 'IFSC_GIFT_CITY_LISTED_EXCHANGE' // 4% rate
  | 'STANDARD_FOREIGN_CURRENCY_LOAN_OR_BOND'; // 5% rate

export interface Section194lcInput {
  isPayerIndianCompanyOrBusinessTrust: boolean;
  isPayeeNonResidentOrForeignCompany: boolean;
  borrowingListingCategory: BorrowingListingType;
  grossInterestPayableInInr: number;
  payeeHasValidPanOrTaxResidencyCertificate: boolean;
}

export interface Section194lcResult {
  isEligibleForSection194lc: boolean;
  disqualificationReason?: string;
  grossInterestAmount: number;
  statutoryBaseTdsRatePercent: number; // 4% or 5% (or 20% if not qualified)
  cessRatePercent: number; // 4%
  effectiveTdsRatePercent: number;
  baseTdsAmount: number;
  cessAmount: number;
  totalTdsWithheld: number;
  netInterestRemittedOverseas: number;
  taxSavingsVersusStandard20PercentRate: number;
  isGiftCity4PercentRateApplied: boolean;
  notes: string[];
}

export function calculateSection194lcWithholding(input: Section194lcInput): Section194lcResult {
  const notes: string[] = [];
  const interest = Math.max(0, input.grossInterestPayableInInr);

  // Rule 1: Payer and Payee criteria
  if (!input.isPayerIndianCompanyOrBusinessTrust || !input.isPayeeNonResidentOrForeignCompany) {
    return {
      isEligibleForSection194lc: false,
      disqualificationReason:
        'Section 194LC strictly requires payer to be an Indian company/business trust and payee to be a non-resident or foreign company.',
      grossInterestAmount: interest,
      statutoryBaseTdsRatePercent: 20.0,
      cessRatePercent: 4.0,
      effectiveTdsRatePercent: 20.8,
      baseTdsAmount: Math.round(interest * 0.20),
      cessAmount: Math.round(interest * 0.20 * 0.04),
      totalTdsWithheld: Math.round(interest * 0.208),
      netInterestRemittedOverseas: Math.round(interest * 0.792),
      taxSavingsVersusStandard20PercentRate: 0,
      isGiftCity4PercentRateApplied: false,
      notes: ['Ineligible entity pairing for Section 194LC.'],
    };
  }

  // Rule 2: Determine statutory rate (4% IFSC vs 5% Standard)
  const isGiftCity = input.borrowingListingCategory === 'IFSC_GIFT_CITY_LISTED_EXCHANGE';
  const baseRate = isGiftCity ? 4.0 : 5.0;
  const cess = 4.0;
  const effectiveRate = baseRate * (1 + cess / 100); // 4.16% or 5.20%

  const baseTds = (interest * baseRate) / 100;
  const cessAmount = (baseTds * cess) / 100;
  const totalTds = baseTds + cessAmount;
  const netRemitted = interest - totalTds;

  // Comparison against default 20.8% non-resident rate
  const standard20Tax = interest * 0.208;
  const taxSavings = standard20Tax - totalTds;

  if (isGiftCity) {
    notes.push(
      'IFSC GIFT City Super-Concessional Rate: 4.0% base TDS rate applied (Total 4.16% with 4% cess).',
    );
    notes.push(
      'Debt securities listed on recognized stock exchange in IFSC (India INX / NSE IX).',
    );
  } else {
    notes.push(
      'Standard Section 194LC Rate: 5.0% base TDS rate applied (Total 5.20% with 4% cess).',
    );
  }

  notes.push(
    `Massive Cross-Border Tax Arbitrage: Saved ₹${Math.round(taxSavings).toLocaleString('en-IN')} compared to regular 20% non-resident rate.`,
  );

  return {
    isEligibleForSection194lc: true,
    grossInterestAmount: interest,
    statutoryBaseTdsRatePercent: baseRate,
    cessRatePercent: cess,
    effectiveTdsRatePercent: effectiveRate,
    baseTdsAmount: Math.round(baseTds),
    cessAmount: Math.round(cessAmount),
    totalTdsWithheld: Math.round(totalTds),
    netInterestRemittedOverseas: Math.round(netRemitted),
    taxSavingsVersusStandard20PercentRate: Math.round(taxSavings),
    isGiftCity4PercentRateApplied: isGiftCity,
    notes,
  };
}
