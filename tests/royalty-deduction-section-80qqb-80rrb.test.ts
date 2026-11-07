import { calculateRoyaltyTaxDeduction } from "../lib/royaltyDeductionSection80qqb80rrb";

describe("Section 80QQB & Section 80RRB Royalties Tax Deduction (Feature 220)", () => {
  it("should approve up to ₹3,00,000 deduction for book author under Section 80QQB (lump sum)", () => {
    const res = calculateRoyaltyTaxDeduction({
      royaltyType: "AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS",
      grossRoyaltyIncomeReceived: 450000,
      isLumpSumConsideration: true,
      hasForm10cceOr10ccdCertificate: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80QQB");
    expect(res.statutoryMaxCap).toBe(300000);
    expect(res.netSectionDeductionApproved).toBe(300000);
    expect(res.taxableRoyaltyRemaining).toBe(150000); // 450,000 - 300,000
    expect(res.taxSavedEstimateAt30Pct).toBe(93600);
  });

  it("should enforce 15% book sales price cap when not a lump sum", () => {
    // Book sales value = 10,00,000. 15% cap = 1,50,000.
    // Author received 2,00,000 royalty. Eligible capped at 1,50,000!
    const res = calculateRoyaltyTaxDeduction({
      royaltyType: "AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS",
      grossRoyaltyIncomeReceived: 200000,
      isLumpSumConsideration: false,
      bookSalesValue: 1000000,
      hasForm10cceOr10ccdCertificate: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.fifteenPercentSalesCapApplied).toBe(true);
    expect(res.grossRoyaltyEligibleBeforeCap).toBe(150000);
    expect(res.netSectionDeductionApproved).toBe(150000);
  });

  it("should approve patent royalty deduction under Section 80RRB", () => {
    const res = calculateRoyaltyTaxDeduction({
      royaltyType: "PATENT_REGISTERED_UNDER_PATENTS_ACT_1970",
      grossRoyaltyIncomeReceived: 250000,
      isLumpSumConsideration: true,
      hasForm10cceOr10ccdCertificate: true,
    });
    expect(res.isEligible).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80RRB");
    expect(res.netSectionDeductionApproved).toBe(250000);
    expect(res.taxableRoyaltyRemaining).toBe(0);
  });

  it("should reject claim for textbooks and study guides", () => {
    const res = calculateRoyaltyTaxDeduction({
      royaltyType: "TEXTBOOK_GUIDES_JOURNALS_NEWSPAPERS",
      grossRoyaltyIncomeReceived: 100000,
      isLumpSumConsideration: true,
      hasForm10cceOr10ccdCertificate: true,
    });
    expect(res.isEligible).toBe(false);
    expect(res.netSectionDeductionApproved).toBe(0);
  });
});

