import {
  calculateRoyaltyDeduction,
  STATUTORY_ROYALTY_CAP,
} from '../lib/section80qqb80rrbRoyaltyRules';

describe('Feature 326: Section 80QQB & Section 80RRB Royalty Deduction Engine', () => {
  it('approves maximum ₹3,00,000 deduction for book author under Section 80QQB with Form 10CCD', () => {
    const res = calculateRoyaltyDeduction({
      royaltyType: 'BOOK_AUTHOR_80QQB',
      isResidentIndividual: true,
      actualRoyaltyReceived: 450000,
      isLumpSumPayment: true,
      bookType: 'LITERARY_OR_SCIENTIFIC_BOOK',
      hasMandatoryForm10Certificate: true,
      isForeignRoyalty: false,
      isForeignExchangeRemittedWithin6Months: false,
      grossTotalIncome: 1500000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('80QQB');
    expect(res.actualRoyaltyReceived).toBe(450000);
    expect(res.deductibleAmount).toBe(STATUTORY_ROYALTY_CAP); // 300,000
    expect(res.taxSavedAt30Percent).toBe(Math.round(300000 * 0.312));
  });

  it('restricts non-lumpsum book royalty to 15% of total book sales value under Section 80QQB(1)', () => {
    // Total book sales value: ₹10,00,000 -> 15% cap = ₹1,50,000
    // Actual royalty received: ₹2,00,000
    // Eligible royalty pre-cap should be restricted to ₹1,50,000
    const res = calculateRoyaltyDeduction({
      royaltyType: 'BOOK_AUTHOR_80QQB',
      isResidentIndividual: true,
      actualRoyaltyReceived: 200000,
      isLumpSumPayment: false,
      bookType: 'LITERARY_OR_SCIENTIFIC_BOOK',
      totalValueOfBooksSoldDuringFy: 1000000,
      hasMandatoryForm10Certificate: true,
      isForeignRoyalty: false,
      isForeignExchangeRemittedWithin6Months: false,
      grossTotalIncome: 1200000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.eligibleRoyaltyPreCap).toBe(150000);
    expect(res.deductibleAmount).toBe(150000);
  });

  it('approves patent royalty deduction under Section 80RRB for registered patentee', () => {
    const res = calculateRoyaltyDeduction({
      royaltyType: 'PATENT_INVENTOR_80RRB',
      isResidentIndividual: true,
      actualRoyaltyReceived: 250000,
      isLumpSumPayment: true,
      hasMandatoryForm10Certificate: true,
      isForeignRoyalty: false,
      isForeignExchangeRemittedWithin6Months: false,
      grossTotalIncome: 2000000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('80RRB');
    expect(res.deductibleAmount).toBe(250000);
  });

  it('rejects school textbooks and guides under Section 80QQB', () => {
    const res = calculateRoyaltyDeduction({
      royaltyType: 'BOOK_AUTHOR_80QQB',
      isResidentIndividual: true,
      actualRoyaltyReceived: 100000,
      isLumpSumPayment: true,
      bookType: 'SCHOOL_TEXTBOOK_OR_GUIDE',
      hasMandatoryForm10Certificate: true,
      isForeignRoyalty: false,
      isForeignExchangeRemittedWithin6Months: false,
      grossTotalIncome: 800000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('strictly excluded from Section 80QQB');
  });

  it('disqualifies claim if Form 10CCD/10CCE certificate is missing', () => {
    const res = calculateRoyaltyDeduction({
      royaltyType: 'BOOK_AUTHOR_80QQB',
      isResidentIndividual: true,
      actualRoyaltyReceived: 200000,
      isLumpSumPayment: true,
      bookType: 'LITERARY_OR_SCIENTIFIC_BOOK',
      hasMandatoryForm10Certificate: false,
      isForeignRoyalty: false,
      isForeignExchangeRemittedWithin6Months: false,
      grossTotalIncome: 1000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('Form 10CCD certificate');
  });
});
