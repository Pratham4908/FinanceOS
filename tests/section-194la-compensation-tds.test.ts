import { calculateSection194laTds } from "../lib/section194laCompensationTds";

describe("Section 194LA Land Acquisition TDS & RFCTLARR Shield (Feature 187)", () => {
  it("should grant 100% tax exemption and 0% TDS for RFCTLARR Act acquisitions", () => {
    const res = calculateSection194laTds({
      compensationAmount: 5000000,
      isRfctlarrAct: true,
      isAgriculturalLand: false,
      hasValidPan: true,
    });
    expect(res.tdsApplicable).toBe(false);
    expect(res.tdsRate).toBe(0);
    expect(res.tdsAmount).toBe(0);
    expect(res.isTaxExempt).toBe(true);
    expect(res.netDisbursement).toBe(5000000);
  });

  it("should exempt agricultural land from Section 194LA TDS", () => {
    const res = calculateSection194laTds({
      compensationAmount: 1200000,
      isRfctlarrAct: false,
      isAgriculturalLand: true,
      hasValidPan: true,
    });
    expect(res.tdsApplicable).toBe(false);
    expect(res.tdsRate).toBe(0);
    expect(res.isTaxExempt).toBe(true);
  });

  it("should not deduct TDS if non-agricultural compensation is within ₹2.5L threshold", () => {
    const res = calculateSection194laTds({
      compensationAmount: 240000,
      isRfctlarrAct: false,
      isAgriculturalLand: false,
      hasValidPan: true,
    });
    expect(res.tdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
  });

  it("should deduct 10% TDS when compensation exceeds ₹2.5L and PAN is valid", () => {
    const res = calculateSection194laTds({
      compensationAmount: 1000000,
      isRfctlarrAct: false,
      isAgriculturalLand: false,
      hasValidPan: true,
    });
    expect(res.tdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(10);
    expect(res.tdsAmount).toBe(100000);
    expect(res.netDisbursement).toBe(900000);
  });

  it("should apply 20% penal TDS under Section 206AA if PAN is missing", () => {
    const res = calculateSection194laTds({
      compensationAmount: 1000000,
      isRfctlarrAct: false,
      isAgriculturalLand: false,
      hasValidPan: false,
    });
    expect(res.tdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.tdsAmount).toBe(200000);
    expect(res.netDisbursement).toBe(800000);
  });
});
