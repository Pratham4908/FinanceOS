/**
 * Feature 331: Section 80JJA Biodegradable Waste Processing Business 100% Profit Deduction Engine
 *
 * Statutory Reference: Section 80JJA of the Income-tax Act, 1961.
 *
 * Key Statutory Rules:
 * 1. Scope: Profits and gains derived from the business of collecting and processing or
 *    treating of bio-degradable waste for:
 *    - Generating power.
 *    - Producing bio-fertilizers, bio-pesticides or other biological agents.
 *    - Producing bio-gas.
 *    - Making pellets or briquettes for fuel or organic manure.
 * 2. Quantum of Deduction: 100% of the profits and gains derived from such business.
 * 3. 5-Year Consecutive Holiday: Allowed for 5 consecutive assessment years beginning with
 *    the assessment year relevant to the previous year in which such business commences.
 * 4. Ineligible Feedstock: Non-biodegradable waste (plastic, hazardous industrial chemicals,
 *    e-waste, metallurgical scrap) is strictly barred from Section 80JJA deduction.
 * 5. Ceiling: Total deduction capped at Gross Total Income (cannot create an artificial loss).
 */

export type WasteProcessingOutput =
  | 'POWER_GENERATION'
  | 'BIO_FERTILIZER_OR_PESTICIDE'
  | 'BIO_GAS'
  | 'FUEL_PELLETS_OR_BRIQUETTES'
  | 'PLASTIC_OR_EWASTE_RECYCLING'; // Ineligible

export interface Section80jjaInput {
  outputCategory: WasteProcessingOutput;
  isFeedstockBiodegradable: boolean;
  yearsSinceBusinessCommencement: number; // Must be <= 5 consecutive AYs
  netProfitsFromWasteBusiness: number;
  grossTotalIncome: number;
  taxSlabRate: number; // e.g. 0.25 for company, 0.30 for firm/individual
}

export interface Section80jjaResult {
  isEligible: boolean;
  disqualificationReason?: string;
  netProfitsFromWaste: number;
  deductibleAmount: number;
  taxSaved: number;
  remainingTaxableIncome: number;
  consecutiveYearsRemaining: number;
  notes: string[];
}

export function calculateSection80jjaDeduction(input: Section80jjaInput): Section80jjaResult {
  const notes: string[] = [];
  const profits = Math.max(0, input.netProfitsFromWasteBusiness);

  // Rule 1: Feedstock must be 100% biodegradable
  if (!input.isFeedstockBiodegradable || input.outputCategory === 'PLASTIC_OR_EWASTE_RECYCLING') {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80JJA strictly applies to bio-degradable waste. Plastic recycling, electronic waste, and non-biological waste are statutorily ineligible.',
      netProfitsFromWaste: profits,
      deductibleAmount: 0,
      taxSaved: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      consecutiveYearsRemaining: 0,
      notes: ['Ineligible non-biodegradable waste processing.'],
    };
  }

  // Rule 2: 5 Consecutive Assessment Years test
  if (input.yearsSinceBusinessCommencement > 5) {
    return {
      isEligible: false,
      disqualificationReason: `The business has been operating for ${input.yearsSinceBusinessCommencement} assessment years. Section 80JJA deduction is limited to 5 consecutive assessment years from commencement.`,
      netProfitsFromWaste: profits,
      deductibleAmount: 0,
      taxSaved: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      consecutiveYearsRemaining: 0,
      notes: ['Exceeded 5-year statutory tax holiday window.'],
    };
  }

  // 100% deduction capped at Gross Total Income
  const deductibleAmount = Math.min(profits, Math.max(0, input.grossTotalIncome));
  const remainingTaxableIncome = Math.max(0, input.grossTotalIncome - deductibleAmount);
  const taxSaved = Math.round(deductibleAmount * input.taxSlabRate * 1.04); // including 4% cess
  const consecutiveYearsRemaining = Math.max(0, 5 - input.yearsSinceBusinessCommencement);

  notes.push('100% profits deduction approved under Section 80JJA.');
  notes.push(
    `Statutory Window: Year ${input.yearsSinceBusinessCommencement} of 5. (${consecutiveYearsRemaining} years remaining).`,
  );
  if (deductibleAmount < profits) {
    notes.push(
      `Deduction capped at Gross Total Income (₹${input.grossTotalIncome.toLocaleString('en-IN')}).`,
    );
  }

  return {
    isEligible: true,
    netProfitsFromWaste: profits,
    deductibleAmount,
    taxSaved,
    remainingTaxableIncome,
    consecutiveYearsRemaining,
    notes,
  };
}
