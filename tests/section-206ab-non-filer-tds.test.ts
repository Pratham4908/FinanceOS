import { evaluateSection206abNonFilerTds } from "../lib/section206abNonFilerTds";

describe("Section 206AB / 206CCA Higher TDS for Non-Filers (Feature 205)", () => {
  it("should exempt excluded sections like Salary (192) from 206AB", () => {
    const res = evaluateSection206abNonFilerTds({
      hasFiledItrForPrecedingYear: false,
      aggregateTdsTcsPrecedingYear: 120000,
      normalTdsOrTcsRate: 20,
      paymentAmount: 200000,
      sectionCode: "192",
      isSalaryOrProvidentFundOrLottery: true,
    });
    expect(res.isSectionExcludedFrom206AB).toBe(true);
    expect(res.isSpecifiedPersonNonFiler).toBe(false);
    expect(res.finalEffectiveRate).toBe(20);
    expect(res.incrementalTaxPenalty).toBe(0);
  });

  it("should apply standard TDS if taxpayer has filed ITR", () => {
    const res = evaluateSection206abNonFilerTds({
      hasFiledItrForPrecedingYear: true,
      aggregateTdsTcsPrecedingYear: 100000,
      normalTdsOrTcsRate: 10,
      paymentAmount: 500000,
      sectionCode: "194J",
      isSalaryOrProvidentFundOrLottery: false,
    });
    expect(res.isSpecifiedPersonNonFiler).toBe(false);
    expect(res.finalEffectiveRate).toBe(10);
    expect(res.punitiveTdsAmount).toBe(50000);
    expect(res.incrementalTaxPenalty).toBe(0);
  });

  it("should apply standard rate if TDS in prior year was under ₹50,000 threshold", () => {
    const res = evaluateSection206abNonFilerTds({
      hasFiledItrForPrecedingYear: false,
      aggregateTdsTcsPrecedingYear: 35000, // < 50,000
      normalTdsOrTcsRate: 2,
      paymentAmount: 100000,
      sectionCode: "194C",
      isSalaryOrProvidentFundOrLottery: false,
    });
    expect(res.isSpecifiedPersonNonFiler).toBe(false);
    expect(res.finalEffectiveRate).toBe(2);
  });

  it("should enforce higher of 2x normal rate or 5% on specified non-filer", () => {
    // Normal rate: 1% (194C). 2x rate is 2%. Higher of 2% or 5% is 5%!
    const res = evaluateSection206abNonFilerTds({
      hasFiledItrForPrecedingYear: false,
      aggregateTdsTcsPrecedingYear: 80000,
      normalTdsOrTcsRate: 1,
      paymentAmount: 1000000,
      sectionCode: "194C",
      isSalaryOrProvidentFundOrLottery: false,
    });
    expect(res.isSpecifiedPersonNonFiler).toBe(true);
    expect(res.standardTdsRate).toBe(1);
    expect(res.punitiveTdsRate).toBe(5); // Max(2*1, 5) = 5
    expect(res.standardTdsAmount).toBe(10000);
    expect(res.punitiveTdsAmount).toBe(50000);
    expect(res.incrementalTaxPenalty).toBe(40000);
  });

  it("should double rate if 2x normal rate is higher than 5%", () => {
    // Normal rate: 10% (194J). 2x rate is 20%. Max(20%, 5%) = 20%!
    const res = evaluateSection206abNonFilerTds({
      hasFiledItrForPrecedingYear: false,
      aggregateTdsTcsPrecedingYear: 60000,
      normalTdsOrTcsRate: 10,
      paymentAmount: 400000,
      sectionCode: "194J",
      isSalaryOrProvidentFundOrLottery: false,
    });
    expect(res.isSpecifiedPersonNonFiler).toBe(true);
    expect(res.punitiveTdsRate).toBe(20);
    expect(res.punitiveTdsAmount).toBe(80000);
    expect(res.incrementalTaxPenalty).toBe(40000);
  });
});
