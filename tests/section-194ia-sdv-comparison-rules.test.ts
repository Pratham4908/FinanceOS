import {
  evaluateSection194iaSdvTds,
  SEC_194IA_THRESHOLD,
  SEC_194IA_STANDARD_RATE,
} from "../lib/section194iaSdvComparisonRules";

describe("Feature 300: Section 194-IA 1% TDS Stamp Duty Value vs Consideration Rules", () => {
  it("should calculate 1% TDS on higher Stamp Duty Value when SDV > Consideration", () => {
    const res = evaluateSection194iaSdvTds({
      actualSaleConsideration: 6000000, // ₹60 Lakhs
      stampDutyValue: 7500000, // ₹75 Lakhs SDV
      isRuralAgriculturalLand: false,
      hasValidSellerPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.baseChosenDescription).toBe("STAMP_DUTY_VALUE_IS_HIGHER");
    expect(res.baseAmountForTds).toBe(7500000);
    expect(res.tdsRatePercent).toBe(1.0);
    expect(res.tdsAmountToDeduct).toBe(75000); // 1% of 75,00,000
    expect(res.netPayableToSeller).toBe(6000000 - 75000); // Consideration minus TDS
  });

  it("should trigger TDS when consideration is < ₹50L but SDV is >= ₹50L", () => {
    const res = evaluateSection194iaSdvTds({
      actualSaleConsideration: 4500000, // ₹45 Lakhs (below 50L)
      stampDutyValue: 5200000, // ₹52 Lakhs (above 50L)
      isRuralAgriculturalLand: false,
      hasValidSellerPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.baseAmountForTds).toBe(5200000);
    expect(res.tdsAmountToDeduct).toBe(52000); // 1% of 52,00,000
  });

  it("should exempt transaction when both consideration and SDV are below ₹50 Lakhs", () => {
    const res = evaluateSection194iaSdvTds({
      actualSaleConsideration: 4200000,
      stampDutyValue: 4600000,
      isRuralAgriculturalLand: false,
      hasValidSellerPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmountToDeduct).toBe(0);
    expect(res.netPayableToSeller).toBe(4200000);
  });

  it("should completely exempt rural agricultural land", () => {
    const res = evaluateSection194iaSdvTds({
      actualSaleConsideration: 8000000,
      stampDutyValue: 9000000,
      isRuralAgriculturalLand: true, // Rural
      hasValidSellerPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isExemptRuralLand).toBe(true);
    expect(res.tdsAmountToDeduct).toBe(0);
  });
});

