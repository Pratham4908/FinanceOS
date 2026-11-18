import {
  calculateSection194ldFiiWithholding,
  SECTION_194LD_BASE_RATE,
} from "../lib/section194ldFiiBondTdsRules";

describe("Feature 361: Section 194-LD FPI/FII Concessional Rupee Bond TDS", () => {
  it("withholds 5.2% (5% + 4% cess) on ₹5 Crore G-Sec interest paid to registered FPI", () => {
    const res = calculateSection194ldFiiWithholding({
      isPayeeRegisteredFpiOrFii: true,
      debtInstrumentCategory: "GOVERNMENT_SECURITIES_GSEC_OR_SDL",
      grossInterestPayableInInr: 50000000, // 5 Crores
      payeeHasValidTaxResidencyCertificateOrPan: true,
    });

    expect(res.isEligibleForSection194ld).toBe(true);
    expect(res.statutoryBaseRatePercent).toBe(5.0);
    expect(res.effectiveTdsRatePercent).toBe(5.2);
    expect(res.totalTdsDeductible).toBe(2600000); // 5.2% of 5 Cr
    expect(res.netInterestDisbursedToFpi).toBe(47400000);
    expect(res.taxSavedVersus20PercentDefaultRate).toBe(7800000);
  });

  it("applies standard 20.8% non-resident rate if payee is not a registered FPI", () => {
    const res = calculateSection194ldFiiWithholding({
      isPayeeRegisteredFpiOrFii: false,
      debtInstrumentCategory: "RUPEE_DENOMINATED_CORPORATE_BONDS",
      grossInterestPayableInInr: 10000000,
      payeeHasValidTaxResidencyCertificateOrPan: true,
    });

    expect(res.isEligibleForSection194ld).toBe(false);
    expect(res.statutoryBaseRatePercent).toBe(20.0);
    expect(res.effectiveTdsRatePercent).toBe(20.8);
    expect(res.totalTdsDeductible).toBe(2080000);
  });
});
