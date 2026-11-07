import { calculateSection194cContractorTds } from "../lib/section194cContractorTds";

describe("Section 194C Contractor & Subcontractor TDS (Feature 207)", () => {
  it("should exempt goods transport operator owning <= 10 vehicles under Section 194C(6)", () => {
    const res = calculateSection194cContractorTds({
      contractorType: "INDIVIDUAL_OR_HUF",
      singleInvoiceAmount: 75000,
      aggregatePaymentsInFy: 250000,
      isGoodsTransportOperatorOwningUnder10Vehicles: true,
      contractorHasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isTransportExemptionApplied).toBe(true);
    expect(res.tdsDeductibleAmount).toBe(0);
    expect(res.netPayoutToContractor).toBe(75000);
  });

  it("should not deduct TDS if single invoice <= ₹30,000 and aggregate <= ₹1,00,000", () => {
    const res = calculateSection194cContractorTds({
      contractorType: "INDIVIDUAL_OR_HUF",
      singleInvoiceAmount: 25000,
      aggregatePaymentsInFy: 70000,
      isGoodsTransportOperatorOwningUnder10Vehicles: false,
      contractorHasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductibleAmount).toBe(0);
  });

  it("should deduct 1% TDS on individual contractor when single invoice > ₹30,000", () => {
    const res = calculateSection194cContractorTds({
      contractorType: "INDIVIDUAL_OR_HUF",
      singleInvoiceAmount: 45000,
      aggregatePaymentsInFy: 45000,
      isGoodsTransportOperatorOwningUnder10Vehicles: false,
      contractorHasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(1);
    expect(res.tdsDeductibleAmount).toBe(450);
    expect(res.netPayoutToContractor).toBe(44550);
  });

  it("should deduct 2% TDS on private limited company contractor when aggregate > ₹1,00,000", () => {
    const res = calculateSection194cContractorTds({
      contractorType: "COMPANY_OR_PARTNERSHIP_OR_LLP",
      singleInvoiceAmount: 20000, // single invoice under 30k, but aggregate > 100k
      aggregatePaymentsInFy: 115000,
      isGoodsTransportOperatorOwningUnder10Vehicles: false,
      contractorHasValidPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(2);
    expect(res.tdsDeductibleAmount).toBe(400); // 2% of 20,000
    expect(res.netPayoutToContractor).toBe(19600);
  });

  it("should charge 20% penal TDS if contractor has no PAN", () => {
    const res = calculateSection194cContractorTds({
      contractorType: "INDIVIDUAL_OR_HUF",
      singleInvoiceAmount: 50000,
      aggregatePaymentsInFy: 50000,
      isGoodsTransportOperatorOwningUnder10Vehicles: false,
      contractorHasValidPan: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.tdsDeductibleAmount).toBe(10000);
    expect(res.netPayoutToContractor).toBe(40000);
  });
});

