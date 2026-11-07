import { evaluateSection194jSplitTds } from "../lib/section194jSplitSentinel";

describe("Section 194J Technical 2% vs Professional 10% Split (Feature 211)", () => {
  it("should charge 2% TDS on Fees for Technical Services (FTS) exceeding ₹30k", () => {
    const res = evaluateSection194jSplitTds({
      serviceType: "FEES_FOR_TECHNICAL_SERVICES_FTS",
      invoiceAmount: 50000,
      aggregatePaidInFyForCategory: 50000,
      hasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRate).toBe(2);
    expect(res.tdsDeductibleAmount).toBe(1000); // 2% of 50,000
    expect(res.netPayableToServiceVendor).toBe(49000);
  });

  it("should charge 10% TDS on Professional Services (Legal/CA/Consulting)", () => {
    const res = evaluateSection194jSplitTds({
      serviceType: "PROFESSIONAL_SERVICES_LEGAL_MEDICAL_CA_TECH_CONSULTANCY",
      invoiceAmount: 100000,
      aggregatePaidInFyForCategory: 100000,
      hasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRate).toBe(10);
    expect(res.tdsDeductibleAmount).toBe(10000); // 10% of 100,000
    expect(res.netPayableToServiceVendor).toBe(90000);
  });

  it("should deduct 10% TDS on Director Remuneration / Sitting Fees even below ₹30k (no threshold)", () => {
    const res = evaluateSection194jSplitTds({
      serviceType: "DIRECTOR_REMUNERATION_SITTING_FEES",
      invoiceAmount: 15000, // under 30k
      aggregatePaidInFyForCategory: 15000,
      hasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryThreshold).toBe(0);
    expect(res.isDirectorFeeNoThresholdRuleApplied).toBe(true);
    expect(res.applicableTdsRate).toBe(10);
    expect(res.tdsDeductibleAmount).toBe(1500);
    expect(res.netPayableToServiceVendor).toBe(13500);
  });

  it("should not deduct TDS if normal technical services are within ₹30,000 in FY", () => {
    const res = evaluateSection194jSplitTds({
      serviceType: "FEES_FOR_TECHNICAL_SERVICES_FTS",
      invoiceAmount: 25000,
      aggregatePaidInFyForCategory: 25000,
      hasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductibleAmount).toBe(0);
  });

  it("should apply 20% penal rate under Section 206AA if vendor lacks PAN", () => {
    const res = evaluateSection194jSplitTds({
      serviceType: "FEES_FOR_TECHNICAL_SERVICES_FTS",
      invoiceAmount: 60000,
      aggregatePaidInFyForCategory: 60000,
      hasValidPan: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRate).toBe(20);
    expect(res.tdsDeductibleAmount).toBe(12000);
  });
});

