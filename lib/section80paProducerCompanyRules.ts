/**
 * Feature 353: Section 80PA Producer Companies (FPO) 100% Tax Holiday Engine
 *
 * Statutory References:
 * - Section 80PA of the Income-tax Act, 1961 (inserted by Finance Act, 2018).
 * - Companies Act, 2013 (Chapter XXIA - Producer Companies).
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee: Producer Company (Farmer Producer Organisation - FPO) as defined in Section 378A / 581A of Companies Act.
 * 2. ₹100 Crore Turnover Ceiling: Total turnover of the producer company must be LESS THAN ₹100 Crores in ANY previous year.
 * 3. 100% Deduction of Eligible Profits:
 *    - 100% deduction of profits and gains derived from:
 *      (a) Marketing of agricultural produce grown by its members, or
 *      (b) Purchase of agricultural inputs, seeds, livestock or implements for supplying them to its members, or
 *      (c) Processing of the agricultural produce of its members.
 * 4. Tenure: Available for 5 consecutive assessment years starting from the AY relevant to the previous year
 *    in which the producer company commenced business.
 * 5. Other Business Activities: Profits from non-eligible business activities remain normally taxable.
 */

export interface Section80paInput {
  isProducerCompanyUnderCompaniesAct: boolean;
  totalTurnoverInPreviousYear: number; // Must be < ₹100 Crores (₹1,00,00,00,000)
  eligibleMemberAgriProfits: number; // From marketing, inputs, seeds, processing
  nonEligibleOtherBusinessProfits: number;
  yearsSinceCommencement: number; // 1 to 5 years
  corporateTaxRatePercent: number; // e.g. 22% or 25%
}

export interface Section80paResult {
  isEligible: boolean;
  disqualificationReason?: string;
  totalTurnover: number;
  isWithin100CroreTurnoverCap: boolean;
  isWithin5YearHolidayWindow: boolean;
  eligibleProfits100PercentExempt: number;
  taxableNonEligibleProfits: number;
  taxSaved: number;
  effectiveTaxLiability: number;
  notes: string[];
}

export const SECTION_80PA_TURNOVER_CAP = 1000000000; // ₹100 Crores

export function calculateSection80paTaxHoliday(input: Section80paInput): Section80paResult {
  const notes: string[] = [];
  const turnover = Math.max(0, input.totalTurnoverInPreviousYear);
  const eligibleProfits = Math.max(0, input.eligibleMemberAgriProfits);
  const nonEligibleProfits = Math.max(0, input.nonEligibleOtherBusinessProfits);
  const taxRate = (input.corporateTaxRatePercent || 22) / 100;

  // Rule 1: Legal entity test
  if (!input.isProducerCompanyUnderCompaniesAct) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80PA applies exclusively to Producer Companies (FPOs) registered under the Companies Act. Other corporate entities or trusts are ineligible.',
      totalTurnover: turnover,
      isWithin100CroreTurnoverCap: turnover < SECTION_80PA_TURNOVER_CAP,
      isWithin5YearHolidayWindow: input.yearsSinceCommencement <= 5,
      eligibleProfits100PercentExempt: 0,
      taxableNonEligibleProfits: eligibleProfits + nonEligibleProfits,
      taxSaved: 0,
      effectiveTaxLiability: Math.round((eligibleProfits + nonEligibleProfits) * taxRate),
      notes: ['Ineligible legal structure.'],
    };
  }

  // Rule 2: ₹100 Crore turnover cap test
  const isTurnoverCompliant = turnover < SECTION_80PA_TURNOVER_CAP;
  if (!isTurnoverCompliant) {
    return {
      isEligible: false,
      disqualificationReason: `Total turnover of ₹${(turnover / 10000000).toFixed(2)} Crores exceeds the strict ₹100 Crore ceiling under Section 80PA(1). Tax holiday is forfeited.`,
      totalTurnover: turnover,
      isWithin100CroreTurnoverCap: false,
      isWithin5YearHolidayWindow: input.yearsSinceCommencement <= 5,
      eligibleProfits100PercentExempt: 0,
      taxableNonEligibleProfits: eligibleProfits + nonEligibleProfits,
      taxSaved: 0,
      effectiveTaxLiability: Math.round((eligibleProfits + nonEligibleProfits) * taxRate),
      notes: ['Turnover exceeded ₹100 Crore cap.'],
    };
  }

  // Rule 3: 5 consecutive assessment years window
  const isWithinWindow = input.yearsSinceCommencement <= 5;
  if (!isWithinWindow) {
    return {
      isEligible: false,
      disqualificationReason: `Entity has completed ${input.yearsSinceCommencement} years since commencement. Section 80PA holiday is restricted to 5 consecutive assessment years.`,
      totalTurnover: turnover,
      isWithin100CroreTurnoverCap: true,
      isWithin5YearHolidayWindow: false,
      eligibleProfits100PercentExempt: 0,
      taxableNonEligibleProfits: eligibleProfits + nonEligibleProfits,
      taxSaved: 0,
      effectiveTaxLiability: Math.round((eligibleProfits + nonEligibleProfits) * taxRate),
      notes: ['5-year holiday duration elapsed.'],
    };
  }

  // Eligible for 100% deduction on eligible profits
  const exemptProfits = eligibleProfits;
  const taxable = nonEligibleProfits;
  const taxSaved = exemptProfits * taxRate;
  const taxPayable = taxable * taxRate;

  notes.push(
    `100% Tax Holiday Approved: ₹${exemptProfits.toLocaleString('en-IN')} profits from member agricultural marketing/processing fully exempt under Section 80PA.`,
  );
  if (nonEligibleProfits > 0) {
    notes.push(
      `Non-eligible secondary profits: ₹${taxable.toLocaleString('en-IN')} subject to standard corporate tax @ ${(taxRate * 100).toFixed(0)}%.`,
    );
  } else {
    notes.push('100% Tax-Free Corporate Status: Zero corporate income tax payable.');
  }

  return {
    isEligible: true,
    totalTurnover: turnover,
    isWithin100CroreTurnoverCap: true,
    isWithin5YearHolidayWindow: true,
    eligibleProfits100PercentExempt: exemptProfits,
    taxableNonEligibleProfits: taxable,
    taxSaved: Math.round(taxSaved),
    effectiveTaxLiability: Math.round(taxPayable),
    notes,
  };
}
