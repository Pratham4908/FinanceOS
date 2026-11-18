/**
 * Feature 326: Section 80QQB & Section 80RRB ₹3 Lakh Royalty Income Exemption & Form 10CCE Sentinel
 *
 * Statutory References:
 * - Section 80QQB of the Income-tax Act, 1961 (Deduction in respect of royalty income of authors of books).
 * - Section 80RRB of the Income-tax Act, 1961 (Deduction in respect of royalty on patents).
 * - Rule 29A & Form 10CCD (Certificate for Section 80QQB).
 * - Rule 29C & Form 10CCE (Certificate for Section 80RRB).
 *
 * Key Statutory Rules:
 * 1. Eligibility: Resident individual authors of literary, artistic, or scientific books (80QQB)
 *    and resident individual patentees registered under the Patents Act, 1970 (80RRB).
 * 2. Maximum Statutory Ceiling: Up to ₹3,00,000 or the actual royalty received, whichever is less.
 * 3. 80QQB Non-Lumpsum 15% Cap: Where royalty is not paid in lumpsum, the eligible royalty
 *    income for deduction cannot exceed 15% of the total value of books sold during the FY.
 * 4. Excluded Publications under 80QQB: Textbooks for schools, guidebooks, summaries,
 *    newspapers, journals, magazines, diaries, pamphlets, and commentaries.
 * 5. Foreign Royalty Remittance: If royalty is earned outside India, the deduction is allowed
 *    only if the amount is brought into India in convertible foreign exchange within 6 months
 *    from the end of the previous year (or extended RBI period).
 * 6. Mandatory Certificates: Form 10CCD (authors) or Form 10CCE (patentees) duly signed by payor/controller.
 */

export type RoyaltyType = 'BOOK_AUTHOR_80QQB' | 'PATENT_INVENTOR_80RRB';
export type BookType = 'LITERARY_OR_SCIENTIFIC_BOOK' | 'SCHOOL_TEXTBOOK_OR_GUIDE';

export interface RoyaltyDeductionInput {
  royaltyType: RoyaltyType;
  isResidentIndividual: boolean;
  actualRoyaltyReceived: number;
  isLumpSumPayment: boolean;
  bookType?: BookType;
  totalValueOfBooksSoldDuringFy?: number; // Used for 15% non-lumpsum cap
  hasMandatoryForm10Certificate: boolean; // Form 10CCD or Form 10CCE
  isForeignRoyalty: boolean;
  isForeignExchangeRemittedWithin6Months: boolean;
  grossTotalIncome: number;
}

export interface RoyaltyDeductionResult {
  isEligible: boolean;
  governingSection: '80QQB' | '80RRB' | 'NONE';
  disqualificationReason?: string;
  actualRoyaltyReceived: number;
  eligibleRoyaltyPreCap: number;
  deductibleAmount: number;
  statutoryLimitApplied: number; // ₹3,00,000
  taxSavedAt30Percent: number;
  notes: string[];
}

export const STATUTORY_ROYALTY_CAP = 300000; // ₹3 Lakhs

export function calculateRoyaltyDeduction(input: RoyaltyDeductionInput): RoyaltyDeductionResult {
  const notes: string[] = [];
  const rawRoyalty = Math.max(0, input.actualRoyaltyReceived);

  // Rule 1: Assessee must be a resident individual
  if (!input.isResidentIndividual) {
    return {
      isEligible: false,
      governingSection: 'NONE',
      disqualificationReason:
        'Sections 80QQB and 80RRB are exclusively applicable to resident individuals. Non-residents or corporate entities are ineligible.',
      actualRoyaltyReceived: rawRoyalty,
      eligibleRoyaltyPreCap: 0,
      deductibleAmount: 0,
      statutoryLimitApplied: STATUTORY_ROYALTY_CAP,
      taxSavedAt30Percent: 0,
      notes: ['Ineligible non-resident status.'],
    };
  }

  // Rule 2: Mandatory Form 10CCD / Form 10CCE certificate
  if (!input.hasMandatoryForm10Certificate) {
    return {
      isEligible: false,
      governingSection: input.royaltyType === 'BOOK_AUTHOR_80QQB' ? '80QQB' : '80RRB',
      disqualificationReason:
        input.royaltyType === 'BOOK_AUTHOR_80QQB'
          ? 'Mandatory Form 10CCD certificate from publisher not furnished.'
          : 'Mandatory Form 10CCE certificate from patent payor not furnished.',
      actualRoyaltyReceived: rawRoyalty,
      eligibleRoyaltyPreCap: 0,
      deductibleAmount: 0,
      statutoryLimitApplied: STATUTORY_ROYALTY_CAP,
      taxSavedAt30Percent: 0,
      notes: ['Missing statutory certification.'],
    };
  }

  // Rule 3: Foreign royalty repatriation within 6 months
  if (input.isForeignRoyalty && !input.isForeignExchangeRemittedWithin6Months) {
    return {
      isEligible: false,
      governingSection: input.royaltyType === 'BOOK_AUTHOR_80QQB' ? '80QQB' : '80RRB',
      disqualificationReason:
        'Foreign royalty was not remitted into India in convertible foreign exchange within 6 months from the end of the previous year.',
      actualRoyaltyReceived: rawRoyalty,
      eligibleRoyaltyPreCap: 0,
      deductibleAmount: 0,
      statutoryLimitApplied: STATUTORY_ROYALTY_CAP,
      taxSavedAt30Percent: 0,
      notes: ['Failed statutory foreign exchange repatriation timeline.'],
    };
  }

  let eligibleRoyaltyPreCap = rawRoyalty;

  if (input.royaltyType === 'BOOK_AUTHOR_80QQB') {
    // Rule 4: Excluded book types
    if (input.bookType === 'SCHOOL_TEXTBOOK_OR_GUIDE') {
      return {
        isEligible: false,
        governingSection: '80QQB',
        disqualificationReason:
          'Textbooks for schools, guidebooks, summaries, journals, and commentaries are strictly excluded from Section 80QQB.',
        actualRoyaltyReceived: rawRoyalty,
        eligibleRoyaltyPreCap: 0,
        deductibleAmount: 0,
        statutoryLimitApplied: STATUTORY_ROYALTY_CAP,
        taxSavedAt30Percent: 0,
        notes: ['Excluded publication category.'],
      };
    }

    // Rule 5: 15% non-lumpsum cap on book sales value
    if (!input.isLumpSumPayment && input.totalValueOfBooksSoldDuringFy) {
      const fifteenPercentCap = Math.round(input.totalValueOfBooksSoldDuringFy * 0.15);
      if (rawRoyalty > fifteenPercentCap) {
        eligibleRoyaltyPreCap = fifteenPercentCap;
        notes.push(
          `Section 80QQB(1) 15% non-lumpsum cap applied: Royalty restricted to ₹${fifteenPercentCap.toLocaleString('en-IN')} (15% of book sales value ₹${input.totalValueOfBooksSoldDuringFy.toLocaleString('en-IN')}).`,
        );
      }
    }
  }

  // Cap at ₹3,00,000 statutory limit and Gross Total Income
  const deductibleAmount = Math.min(
    eligibleRoyaltyPreCap,
    STATUTORY_ROYALTY_CAP,
    Math.max(0, input.grossTotalIncome),
  );
  const taxSavedAt30Percent = Math.round(deductibleAmount * 0.312); // with 4% cess

  const section = input.royaltyType === 'BOOK_AUTHOR_80QQB' ? '80QQB' : '80RRB';
  notes.push(`Section ${section} deduction granted: Maximum statutory limit is ₹3,00,000.`);

  return {
    isEligible: true,
    governingSection: section,
    actualRoyaltyReceived: rawRoyalty,
    eligibleRoyaltyPreCap,
    deductibleAmount,
    statutoryLimitApplied: STATUTORY_ROYALTY_CAP,
    taxSavedAt30Percent,
    notes,
  };
}
