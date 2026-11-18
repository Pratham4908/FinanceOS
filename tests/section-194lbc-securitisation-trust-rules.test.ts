import { calculateSection194lbcWithholding } from "../lib/section194lbcSecuritisationTrustRules";

describe("Feature 357: Section 194-LBC Securitisation Trust Income Distribution TDS Sentinel", () => {
  it("deducts 25% TDS for resident individual investors", () => {
    const res = calculateSection194lbcWithholding({
      investorType: "RESIDENT_INDIVIDUAL_OR_HUF",
      grossDistributionAmount: 200000,
      investorHasValidPan: true,
    });

    expect(res.isTdsMandatory).toBe(true);
    expect(res.baseTdsRatePercent).toBe(25.0);
    expect(res.effectiveWithholdingRatePercent).toBe(25.0);
    expect(res.tdsDeductible).toBe(50000);
    expect(res.netDistributionDisbursed).toBe(150000);
    expect(res.statutoryWithholdingForm).toBe("FORM_26Q");
  });

  it("deducts 30% TDS for resident corporate investors", () => {
    const res = calculateSection194lbcWithholding({
      investorType: "RESIDENT_COMPANY_OR_FIRM",
      grossDistributionAmount: 1000000,
      investorHasValidPan: true,
    });

    expect(res.baseTdsRatePercent).toBe(30.0);
    expect(res.tdsDeductible).toBe(300000);
    expect(res.netDistributionDisbursed).toBe(700000);
  });

  it("deducts 41.6% (40% + 4% cess) for foreign companies on Form 27Q", () => {
    const res = calculateSection194lbcWithholding({
      investorType: "FOREIGN_COMPANY",
      grossDistributionAmount: 1000000,
      investorHasValidPan: true,
    });

    expect(res.baseTdsRatePercent).toBe(40.0);
    expect(res.effectiveWithholdingRatePercent).toBe(41.6);
    expect(res.tdsDeductible).toBe(416000);
    expect(res.statutoryWithholdingForm).toBe("FORM_27Q");
  });
});
