/**
 * Feature 358: Section 80-M Domestic Corporate Inter-Corporate Dividend Double-Tax Relief Engine
 *
 * Statutory References:
 * - Section 80M of the Income-tax Act, 1961 (re-introduced by Finance Act, 2020).
 * - Section 139(1) (Due date of furnishing corporate return of income).
 *
 * Key Statutory Rules:
 * 1. Scope: Eliminates the cascading double taxation of dividends for domestic companies.
 * 2. Qualified Inbound Dividends:
 *    - Dividend received by a domestic company from:
 *      (a) Another domestic company,
 *      (b) A foreign company, or
 *      (c) A business trust (REIT / InvIT).
 * 3. Deduction Formula:
 *    - Deduction = Minimum(Dividends Received, Dividends Distributed to own shareholders on or before the Due Date).
 * 4. Statutory Due Date:
 *    - Dividends must be declared and distributed on or before the date ONE MONTH PRIOR to the due date
 *      for filing the corporate return of income under Section 139(1) (usually October 31 for audited companies).
 * 5. Net Corporate Tax Relief:
 *    - Prevents corporate dividend income from being taxed at standard 22% / 25% rates before reaching shareholders.
 */

export interface Section80mInput {
  isDomesticCompany: boolean;
  dividendReceivedFromDomesticCompanies: number;
  dividendReceivedFromForeignCompanies: number;
  dividendReceivedFromBusinessTrusts: number;
  dividendDistributedToOwnShareholdersBeforeDueDate: number;
  grossTotalIncomeOfCompany: number;
  corporateTaxRatePercent: number; // e.g. 22% (Sec 115BAA) or 25%
}

export interface Section80mResult {
  isEligible: boolean;
  disqualificationReason?: string;
  totalQualifiedDividendReceived: number;
  dividendDistributedBeforeDueDate: number;
  approvedSection80mDeduction: number;
  taxableDividendRetained: number;
  corporateTaxSaved: number;
  isCascadingTaxCompletelyEliminated: boolean;
  notes: string[];
}

export function calculateSection80mDeduction(input: Section80mInput): Section80mResult {
  const notes: string[] = [];
  const taxRate = (input.corporateTaxRatePercent || 22) / 100;
  const gti = Math.max(0, input.grossTotalIncomeOfCompany);

  // Rule 1: Assessee must be a Domestic Company
  if (!input.isDomesticCompany) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80M applies exclusively to Domestic Companies. Foreign companies and non-corporate entities are ineligible.',
      totalQualifiedDividendReceived: 0,
      dividendDistributedBeforeDueDate: 0,
      approvedSection80mDeduction: 0,
      taxableDividendRetained: 0,
      corporateTaxSaved: 0,
      isCascadingTaxCompletelyEliminated: false,
      notes: ['Ineligible entity type.'],
    };
  }

  const totalReceived =
    Math.max(0, input.dividendReceivedFromDomesticCompanies) +
    Math.max(0, input.dividendReceivedFromForeignCompanies) +
    Math.max(0, input.dividendReceivedFromBusinessTrusts);

  const distributed = Math.max(0, input.dividendDistributedToOwnShareholdersBeforeDueDate);

  // Deduction cannot exceed dividend received or dividend distributed
  const approvedDeduction = Math.min(totalReceived, distributed, gti);
  const retainedTaxable = Math.max(0, totalReceived - approvedDeduction);
  const taxSaved = approvedDeduction * taxRate;
  const isCompleteElimination = distributed >= totalReceived;

  if (isCompleteElimination) {
    notes.push(
      'Full Cascading Relief: 100% of inter-corporate dividend passed through to shareholders before statutory due date.',
    );
    notes.push('Zero corporate tax payable on inbound dividend income under Section 80M.');
  } else {
    notes.push(
      `Partial Section 80M Deduction: ₹${approvedDeduction.toLocaleString('en-IN')} distributed; remaining ₹${retainedTaxable.toLocaleString('en-IN')} retained dividend subject to corporate tax.`,
    );
  }

  return {
    isEligible: true,
    totalQualifiedDividendReceived: totalReceived,
    dividendDistributedBeforeDueDate: distributed,
    approvedSection80mDeduction: Math.round(approvedDeduction),
    taxableDividendRetained: Math.round(retainedTaxable),
    corporateTaxSaved: Math.round(taxSaved),
    isCascadingTaxCompletelyEliminated: isCompleteElimination,
    notes,
  };
}
