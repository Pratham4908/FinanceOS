import { compareCorporateVsBankFd } from "../lib/corporateFdRadar";

describe("Corporate FD vs Bank FD Spread Radar", () => {
  it("calculates 3-year interest spread and explicitly notes lack of DICGC insurance", () => {
    const report = compareCorporateVsBankFd({
      depositAmountInr: 500000,
      corporateFdRatePct: 8.5,
      bankFdRatePct: 7.0,
      tenureYears: 3,
      creditRating: "AAA",
      investorTaxSlabRatePct: 30,
    });

    expect(report.corporateFdInterestInr).toBeGreaterThan(report.bankFdInterestInr);
    expect(report.grossSpreadDifferentialInr).toBeGreaterThan(25000);
    expect(report.postTaxSpreadInr).toBeGreaterThan(17000);
    expect(report.dicgcInsuranceCoverInr).toBe(0); // Zero DICGC insurance!
    expect(report.creditRiskVerdict).toContain("lack DICGC ₹5 Lakh sovereign insurance");
  });
});

