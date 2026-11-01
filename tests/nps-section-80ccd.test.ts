import { calculateNps80ccd, SECTION_80CCD_1B_MAX_LIMIT } from "../lib/npsSection80ccd";

describe("Section 80CCD(1B) Additional ₹50k NPS Tax Shield", () => {
  it("caps deduction at ₹50,000 and calculates 30-year compounding with 30% slab savings", () => {
    const report = calculateNps80ccd({
      annualContributionInr: 50000,
      currentAge: 30,
      retirementAge: 60,
      expectedNpsCagrPct: 10.5,
      taxSlabRatePct: 30,
    });

    expect(report.annualDeductionClaimedInr).toBe(SECTION_80CCD_1B_MAX_LIMIT);
    expect(report.annualDirectTaxSavedInr).toBe(15600); // 50k * 31.2%
    expect(report.totalTaxSavedOverCareerInr).toBe(15600 * 30); // ₹4,68,000 direct tax refunded!
    expect(report.totalPrincipalInvestedInr).toBe(1500000); // 15 Lakhs
    expect(report.projectedRetirementCorpusInr).toBeGreaterThan(9500000); // ~₹1 Crore corpus from just ₹50k/yr!
    expect(report.taxFreeLumpSum60PctInr).toBeGreaterThan(5700000);
    expect(report.estimatedMonthlyPensionInr).toBeGreaterThan(20000);
  });

  it("handles contributions higher than 50k cap", () => {
    const report = calculateNps80ccd({
      annualContributionInr: 100000,
      currentAge: 40,
    });

    expect(report.annualDeductionClaimedInr).toBe(50000);
    expect(report.totalPrincipalInvestedInr).toBe(2000000);
  });
});

