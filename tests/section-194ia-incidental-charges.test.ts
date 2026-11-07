import { calculateSection194iaIncidentalTds } from "../lib/section194iaIncidentalCharges";

describe("Section 194-IA Incidental Charges & Cost of Improvement Aggregator (Feature 217)", () => {
  it("should trigger Section 194-IA when incidental charges push consideration >= ₹50L", () => {
    // Base cost: 48,00,000 (< 50L)
    // Car parking: 3,00,000, Club fee: 2,00,000, Electricity fee: 1,00,000
    // Total = 54,00,000 (>= 50L) -> 1% TDS on 54,00,000 = 54,000
    const res = calculateSection194iaIncidentalTds({
      basePropertyAgreedCost: 4800000,
      carParkingCharges: 300000,
      clubMembershipFee: 200000,
      electricityAndWaterFacilityFee: 100000,
      advanceMaintenanceCharges: 0,
      otherIncidentalCharges: 0,
      hasValidSellerPan: true,
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.isThresholdCrossedViaIncidentalCharges).toBe(true);
    expect(res.totalAggregatedConsideration).toBe(5400000);
    expect(res.tdsRate).toBe(1);
    expect(res.totalTdsDeductibleAmount).toBe(54000);
    expect(res.netPayableToBuilderOrSeller).toBe(5346000);
  });

  it("should not apply TDS if total consideration including all incidentals is below ₹50 Lakhs", () => {
    const res = calculateSection194iaIncidentalTds({
      basePropertyAgreedCost: 4200000,
      carParkingCharges: 200000,
      clubMembershipFee: 100000,
      electricityAndWaterFacilityFee: 50000,
      advanceMaintenanceCharges: 50000,
      otherIncidentalCharges: 0,
      hasValidSellerPan: true,
    });
    expect(res.totalAggregatedConsideration).toBe(4600000);
    expect(res.isSection194iaApplicable).toBe(false);
    expect(res.totalTdsDeductibleAmount).toBe(0);
  });

  it("should charge 20% penal TDS if seller has no PAN", () => {
    const res = calculateSection194iaIncidentalTds({
      basePropertyAgreedCost: 6000000,
      carParkingCharges: 500000,
      clubMembershipFee: 0,
      electricityAndWaterFacilityFee: 0,
      advanceMaintenanceCharges: 0,
      otherIncidentalCharges: 0,
      hasValidSellerPan: false,
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.totalTdsDeductibleAmount).toBe(1300000); // 20% of 65,00,000
  });
});

