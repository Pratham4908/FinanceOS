import {
  evaluateSection194cTransporterTds,
  SEC_194C_SINGLE_INVOICE_THRESHOLD,
  SEC_194C_AGGREGATE_FY_THRESHOLD,
} from "../lib/section194cTransporterExemptionRules";

describe("Feature 287: Section 194C Contractor TDS & Form 15J Exemption", () => {
  it("should exempt small transporter owning <= 10 vehicles with PAN and Form 15I", () => {
    const res = evaluateSection194cTransporterTds({
      invoiceAmount: 50000,
      aggregateFinancialYearPayments: 120000,
      contractorType: "INDIVIDUAL_HUF",
      isGoodsTransportContractor: true,
      ownsTenOrFewerGoodsCarriages: true,
      hasValidPan: true,
      hasSubmittedForm15IDeclaration: true,
    });

    expect(res.tdsApplicable).toBe(false);
    expect(res.tdsRatePercent).toBe(0);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayableToContractor).toBe(50000);
    expect(res.isForm15JRequired).toBe(true);
    expect(res.exemptionReason).toContain("Section 194C(6)");
  });

  it("should deduct 1% TDS if transporter owns more than 10 vehicles", () => {
    const res = evaluateSection194cTransporterTds({
      invoiceAmount: 40000,
      aggregateFinancialYearPayments: 80000,
      contractorType: "INDIVIDUAL_HUF",
      isGoodsTransportContractor: true,
      ownsTenOrFewerGoodsCarriages: false, // > 10 vehicles
      hasValidPan: true,
      hasSubmittedForm15IDeclaration: true,
    });

    expect(res.tdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(1);
    expect(res.tdsAmount).toBe(400); // 1% of 40,000
    expect(res.netPayableToContractor).toBe(39600);
  });

  it("should apply 20% penal rate under Section 206AA if PAN is missing", () => {
    const res = evaluateSection194cTransporterTds({
      invoiceAmount: 50000,
      aggregateFinancialYearPayments: 0,
      contractorType: "COMPANY_FIRM_LLP",
      isGoodsTransportContractor: true,
      ownsTenOrFewerGoodsCarriages: true,
      hasValidPan: false, // No PAN
      hasSubmittedForm15IDeclaration: true,
    });

    expect(res.tdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(10000); // 20% of 50,000
    expect(res.penalRateApplied).toBe(true);
  });

  it("should exempt invoice under ₹30,000 when aggregate is under ₹1,00,000", () => {
    const res = evaluateSection194cTransporterTds({
      invoiceAmount: 25000,
      aggregateFinancialYearPayments: 50000,
      contractorType: "INDIVIDUAL_HUF",
      isGoodsTransportContractor: false,
      ownsTenOrFewerGoodsCarriages: false,
      hasValidPan: true,
      hasSubmittedForm15IDeclaration: false,
    });

    expect(res.tdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayableToContractor).toBe(25000);
  });
});

