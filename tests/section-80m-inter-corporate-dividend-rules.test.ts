import { calculateSection80mDeduction } from "../lib/section80mInterCorporateDividendRules";

describe("Feature 358: Section 80-M Domestic Corporate Inter-Corporate Dividend Relief", () => {
  it("eliminates 100% of corporate tax on dividends redistributed before due date", () => {
    const res = calculateSection80mDeduction({
      isDomesticCompany: true,
      dividendReceivedFromDomesticCompanies: 50000000, // 5 Cr
      dividendReceivedFromForeignCompanies: 20000000, // 2 Cr
      dividendReceivedFromBusinessTrusts: 10000000, // 1 Cr
      dividendDistributedToOwnShareholdersBeforeDueDate: 80000000, // 8 Cr distributed
      grossTotalIncomeOfCompany: 200000000,
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(true);
    expect(res.totalQualifiedDividendReceived).toBe(80000000);
    expect(res.approvedSection80mDeduction).toBe(80000000);
    expect(res.taxableDividendRetained).toBe(0);
    expect(res.corporateTaxSaved).toBe(17600000); // 22% of 8 Cr
    expect(res.isCascadingTaxCompletelyEliminated).toBe(true);
  });

  it("limits deduction to dividend distributed if distribution is less than received", () => {
    const res = calculateSection80mDeduction({
      isDomesticCompany: true,
      dividendReceivedFromDomesticCompanies: 60000000, // 6 Cr
      dividendReceivedFromForeignCompanies: 0,
      dividendReceivedFromBusinessTrusts: 0,
      dividendDistributedToOwnShareholdersBeforeDueDate: 40000000, // 4 Cr distributed
      grossTotalIncomeOfCompany: 100000000,
      corporateTaxRatePercent: 25,
    });

    expect(res.isEligible).toBe(true);
    expect(res.approvedSection80mDeduction).toBe(40000000);
    expect(res.taxableDividendRetained).toBe(20000000);
    expect(res.corporateTaxSaved).toBe(10000000); // 25% of 4 Cr
    expect(res.isCascadingTaxCompletelyEliminated).toBe(false);
  });

  it("disqualifies non-domestic companies", () => {
    const res = calculateSection80mDeduction({
      isDomesticCompany: false, // Foreign company branch
      dividendReceivedFromDomesticCompanies: 10000000,
      dividendReceivedFromForeignCompanies: 0,
      dividendReceivedFromBusinessTrusts: 0,
      dividendDistributedToOwnShareholdersBeforeDueDate: 10000000,
      grossTotalIncomeOfCompany: 50000000,
      corporateTaxRatePercent: 40,
    });

    expect(res.isEligible).toBe(false);
    expect(res.approvedSection80mDeduction).toBe(0);
  });
});
