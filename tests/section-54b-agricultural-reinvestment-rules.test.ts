import { evaluateSection54bExemption } from "../lib/section54bAgriculturalReinvestmentRules";

describe("Feature 289: Section 54B Capital Gains Exemption for Agricultural Land", () => {
  it("should grant 100% exemption when full capital gain is reinvested in new agricultural land", () => {
    const res = evaluateSection54bExemption({
      netSaleConsideration: 5000000,
      indexedOrDirectCostOfAcquisition: 2000000,
      wasUsedForAgricultureAtLeast2Years: true,
      costOfNewAgriculturalLandPurchased: 3500000,
      amountDepositedInCgasBeforeItrDueDate: 0,
      holdingPeriodMonthsOfTransferredLand: 36,
      isIndividualOrHuf: true,
      isUrbanAgriculturalLand: true,
    });

    expect(res.isEligibleForSection54B).toBe(true);
    expect(res.totalCapitalGainGenerated).toBe(3000000);
    expect(res.eligibleInvestmentTotal).toBe(3500000);
    expect(res.exemptCapitalGainUnder54B).toBe(3000000);
    expect(res.netTaxableCapitalGain).toBe(0);
    expect(res.capitalGainType).toBe("LTCG");
  });

  it("should calculate partial taxable gain when investment is less than capital gain", () => {
    const res = evaluateSection54bExemption({
      netSaleConsideration: 4000000,
      indexedOrDirectCostOfAcquisition: 1500000,
      wasUsedForAgricultureAtLeast2Years: true,
      costOfNewAgriculturalLandPurchased: 1500000,
      amountDepositedInCgasBeforeItrDueDate: 500000,
      holdingPeriodMonthsOfTransferredLand: 18, // STCG (< 24 months)
      isIndividualOrHuf: true,
      isUrbanAgriculturalLand: true,
    });

    expect(res.isEligibleForSection54B).toBe(true);
    expect(res.capitalGainType).toBe("STCG");
    expect(res.totalCapitalGainGenerated).toBe(2500000);
    expect(res.eligibleInvestmentTotal).toBe(2000000); // 15L + 5L CGAS
    expect(res.exemptCapitalGainUnder54B).toBe(2000000);
    expect(res.netTaxableCapitalGain).toBe(500000);
    expect(res.cgasComplianceNote).toBeDefined();
  });

  it("should exclude rural agricultural land as non-capital asset", () => {
    const res = evaluateSection54bExemption({
      netSaleConsideration: 6000000,
      indexedOrDirectCostOfAcquisition: 1000000,
      wasUsedForAgricultureAtLeast2Years: true,
      costOfNewAgriculturalLandPurchased: 0,
      amountDepositedInCgasBeforeItrDueDate: 0,
      holdingPeriodMonthsOfTransferredLand: 48,
      isIndividualOrHuf: true,
      isUrbanAgriculturalLand: false, // Rural
    });

    expect(res.isRuralLandCompletelyTaxFree).toBe(true);
    expect(res.netTaxableCapitalGain).toBe(0);
    expect(res.capitalGainType).toBe("EXEMPT_RURAL_ASSET");
  });

  it("should deny Section 54B if land was not used for agriculture for 2 years prior", () => {
    const res = evaluateSection54bExemption({
      netSaleConsideration: 3000000,
      indexedOrDirectCostOfAcquisition: 1000000,
      wasUsedForAgricultureAtLeast2Years: false,
      costOfNewAgriculturalLandPurchased: 2000000,
      amountDepositedInCgasBeforeItrDueDate: 0,
      holdingPeriodMonthsOfTransferredLand: 36,
      isIndividualOrHuf: true,
      isUrbanAgriculturalLand: true,
    });

    expect(res.isEligibleForSection54B).toBe(false);
    expect(res.exemptCapitalGainUnder54B).toBe(0);
    expect(res.netTaxableCapitalGain).toBe(2000000);
    expect(res.disqualificationReasons.length).toBeGreaterThan(0);
  });
});

