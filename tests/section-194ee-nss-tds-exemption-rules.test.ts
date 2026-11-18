import {
  calculateSection194eeNssTds,
  SECTION_194EE_THRESHOLD,
  SECTION_194EE_STANDARD_RATE,
} from "../lib/section194eeNssTdsExemptionRules";

describe("Feature 365: Section 194-EE National Savings Scheme Repayment 20% TDS & Demise Immunity", () => {
  it("deducts 20% TDS on NSS withdrawal by original depositor exceeding ₹2,500", () => {
    const res = calculateSection194eeNssTds({
      payeeType: "ORIGINAL_DEPOSITOR",
      grossNssPayoutAmount: 500000, // 5 Lakhs
      hasSubmittedForm15gOr15h: false,
      payeeHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(20.0);
    expect(res.tdsDeductible).toBe(100000);
    expect(res.netPayoutToPayee).toBe(400000);
    expect(res.is100PercentTaxExemptInHandsOfPayee).toBe(false);
  });

  it("grants complete 100% tax and TDS exemption for legal heirs on demise of depositor", () => {
    const res = calculateSection194eeNssTds({
      payeeType: "LEGAL_HEIR_OR_NOMINEE_ON_DEMISE",
      grossNssPayoutAmount: 800000,
      hasSubmittedForm15gOr15h: false,
      payeeHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductible).toBe(0);
    expect(res.netPayoutToPayee).toBe(800000);
    expect(res.is100PercentTaxExemptInHandsOfPayee).toBe(true);
  });

  it("exempts payouts below ₹2,500 statutory threshold", () => {
    const res = calculateSection194eeNssTds({
      payeeType: "ORIGINAL_DEPOSITOR",
      grossNssPayoutAmount: 2200, // < 2500
      hasSubmittedForm15gOr15h: false,
      payeeHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductible).toBe(0);
  });
});
