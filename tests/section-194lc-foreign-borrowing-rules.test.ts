import { calculateSection194lcWithholding } from "../lib/section194lcForeignBorrowingRules";

describe("Feature 354: Section 194-LC Foreign Currency Borrowing Concessional TDS", () => {
  it("applies 4% base rate (4.16% effective) for debt listed on IFSC GIFT City exchange", () => {
    const res = calculateSection194lcWithholding({
      isPayerIndianCompanyOrBusinessTrust: true,
      isPayeeNonResidentOrForeignCompany: true,
      borrowingListingCategory: "IFSC_GIFT_CITY_LISTED_EXCHANGE",
      grossInterestPayableInInr: 10000000, // ₹1 Crore
      payeeHasValidPanOrTaxResidencyCertificate: true,
    });

    expect(res.isEligibleForSection194lc).toBe(true);
    expect(res.statutoryBaseTdsRatePercent).toBe(4.0);
    expect(res.effectiveTdsRatePercent).toBe(4.16);
    expect(res.totalTdsWithheld).toBe(416000);
    expect(res.netInterestRemittedOverseas).toBe(9584000);
    expect(res.isGiftCity4PercentRateApplied).toBe(true);
    expect(res.taxSavingsVersusStandard20PercentRate).toBe(1664000);
  });

  it("applies 5% base rate (5.2% effective) for standard foreign currency loans/bonds", () => {
    const res = calculateSection194lcWithholding({
      isPayerIndianCompanyOrBusinessTrust: true,
      isPayeeNonResidentOrForeignCompany: true,
      borrowingListingCategory: "STANDARD_FOREIGN_CURRENCY_LOAN_OR_BOND",
      grossInterestPayableInInr: 10000000,
      payeeHasValidPanOrTaxResidencyCertificate: true,
    });

    expect(res.isEligibleForSection194lc).toBe(true);
    expect(res.statutoryBaseTdsRatePercent).toBe(5.0);
    expect(res.effectiveTdsRatePercent).toBe(5.2);
    expect(res.totalTdsWithheld).toBe(520000);
    expect(res.isGiftCity4PercentRateApplied).toBe(false);
  });
});
