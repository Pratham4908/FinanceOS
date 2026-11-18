/**
 * Feature 336: Section 80IAC Start-up 100% Tax Holiday (3 Out of 10 Years) & DPIIT Inter-Ministerial Board Sentinel
 *
 * Statutory References:
 * - Section 80-IAC of the Income-tax Act, 1961.
 * - Department for Promotion of Industry and Internal Trade (DPIIT) Notification No. G.S.R. 127(E).
 * - Finance Act, 2024 (Extension of incorporation sunset date to 31.03.2025).
 *
 * Key Statutory Rules:
 * 1. Eligible Entity: Company or Limited Liability Partnership (LLP) incorporated between
 *    01.04.2016 and 31.03.2025.
 * 2. 100% Profit Holiday: 100% deduction of profits and gains derived from eligible business.
 * 3. 3 Out of 10 Years Flexibility: Assessee can choose any 3 consecutive assessment years
 *    out of a block of 10 years beginning from the year of incorporation.
 * 4. Turnover Ceiling: Total turnover of the business cannot exceed ₹100 Crores in any of the
 *    previous years relevant to the assessment year for which deduction is claimed.
 * 5. Mandatory DPIIT Certification: Must hold an active certificate of eligible business from
 *    the Inter-Ministerial Board of Certification (IMB).
 * 6. Business Criteria: Innovation, development or improvement of products or processes or
 *    services, or a scalable business model with high potential of employment/wealth creation.
 */

export interface Section80iacInput {
  incorporationDateIsWithinEligibleWindow: boolean; // 01.04.2016 to 31.03.2025
  isCompanyOrLlp: boolean;
  yearsSinceIncorporation: number; // 1 to 10
  isYearWithinChosen3YearBlock: boolean;
  hasDpiitImbCertificate: boolean;
  maxTurnoverInAnyPreviousYear: number; // Must not exceed ₹100 Crores
  netEligibleProfits: number;
  grossTotalIncome: number;
  taxSlabRate: number; // e.g. 0.25
}

export interface Section80iacResult {
  isEligible: boolean;
  disqualificationReason?: string;
  netEligibleProfits: number;
  deductibleAmount: number;
  remainingTaxableIncome: number;
  taxSaved: number;
  consecutiveYearsRemainingInBlock: number;
  notes: string[];
}

export const STARTUP_80IAC_TURNOVER_CAP = 1000000000; // ₹100 Crores

export function calculateSection80iacDeduction(input: Section80iacInput): Section80iacResult {
  const notes: string[] = [];
  const profits = Math.max(0, input.netEligibleProfits);

  // Rule 1: Entity type check
  if (!input.isCompanyOrLlp) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80-IAC applies exclusively to incorporated Private Limited Companies or LLPs. Sole proprietorships and partnership firms are ineligible.',
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Ineligible entity structure.'],
    };
  }

  // Rule 2: Incorporation window
  if (!input.incorporationDateIsWithinEligibleWindow) {
    return {
      isEligible: false,
      disqualificationReason:
        'Start-up must be incorporated between April 1, 2016 and March 31, 2025.',
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Incorporation date outside Section 80-IAC statutory window.'],
    };
  }

  // Rule 3: 10-year statutory window
  if (input.yearsSinceIncorporation > 10) {
    return {
      isEligible: false,
      disqualificationReason: `The company is in year ${input.yearsSinceIncorporation} since incorporation. Section 80-IAC holiday must fall within the 10-year window.`,
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Exceeded 10-year statutory window.'],
    };
  }

  // Rule 4: ₹100 Crore turnover limit
  if (input.maxTurnoverInAnyPreviousYear > STARTUP_80IAC_TURNOVER_CAP) {
    return {
      isEligible: false,
      disqualificationReason: `Turnover reached ₹${input.maxTurnoverInAnyPreviousYear.toLocaleString('en-IN')}, exceeding the statutory ₹100 Crore cap under Section 80-IAC(4)(ii).`,
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Breached ₹100 Crore turnover ceiling.'],
    };
  }

  // Rule 5: Inter-Ministerial Board certificate
  if (!input.hasDpiitImbCertificate) {
    return {
      isEligible: false,
      disqualificationReason:
        'Start-up lacks valid Inter-Ministerial Board (IMB) certification from DPIIT under Form-1.',
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Missing DPIIT IMB certification.'],
    };
  }

  // Rule 6: Year within chosen 3-year block
  if (!input.isYearWithinChosen3YearBlock) {
    return {
      isEligible: false,
      disqualificationReason:
        'Current assessment year is not within the start-up chosen 3 consecutive assessment years block.',
      netEligibleProfits: profits,
      deductibleAmount: 0,
      remainingTaxableIncome: input.grossTotalIncome,
      taxSaved: 0,
      consecutiveYearsRemainingInBlock: 0,
      notes: ['Not opted for tax holiday in current assessment year.'],
    };
  }

  // 100% profit deduction capped at Gross Total Income
  const deductibleAmount = Math.min(profits, Math.max(0, input.grossTotalIncome));
  const remainingTaxableIncome = Math.max(0, input.grossTotalIncome - deductibleAmount);
  const taxSaved = Math.round(deductibleAmount * input.taxSlabRate * 1.04); // corporate rate + 4% cess

  notes.push('100% profit tax holiday approved under Section 80-IAC.');
  notes.push(`Active in chosen 3-year holiday block (Year ${input.yearsSinceIncorporation} of 10).`);

  return {
    isEligible: true,
    netEligibleProfits: profits,
    deductibleAmount,
    remainingTaxableIncome,
    taxSaved,
    consecutiveYearsRemainingInBlock: 3,
    notes,
  };
}
