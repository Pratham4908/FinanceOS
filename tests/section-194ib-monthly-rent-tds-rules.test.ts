import {
  evaluateSection194ibRentTds,
  SEC_194IB_MONTHLY_THRESHOLD,
} from "../lib/section194ibMonthlyRentTdsRules";

describe("Feature 307: Section 194-IB Monthly Rent TDS & Rent-Cap Guard Rules", () => {
  it("should deduct 2% TDS post Budget 2024 for rent > ₹50,000/month", () => {
    const res = evaluateSection194ibRentTds({
      monthlyRentAmount: 60000,
      monthsOccupiedInFy: 12,
      deductionDateIso: "2025-03-31", // Post Oct 1, 2024
      hasValidLandlordPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableRatePercent).toBe(2.0);
    expect(res.totalAnnualRentPaid).toBe(720000);
    expect(res.finalTdsToDeduct).toBe(14400); // 2% of 7,20,000
    expect(res.netLastMonthRentPayableToLandlord).toBe(60000 - 14400);
    expect(res.isRentCapGuardActivated).toBe(false);
  });

  it("should activate Section 194-IB(4) Rent-Cap Guard when 20% non-PAN TDS exceeds last month rent", () => {
    const res = evaluateSection194ibRentTds({
      monthlyRentAmount: 60000,
      monthsOccupiedInFy: 12, // Annual = 7,20,000; 20% = 1,44,000 (> 60,000)
      deductionDateIso: "2025-03-31",
      hasValidLandlordPan: false, // Missing PAN
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableRatePercent).toBe(20.0);
    expect(res.rawCalculatedTds).toBe(144000);
    expect(res.isRentCapGuardActivated).toBe(true);
    expect(res.finalTdsToDeduct).toBe(60000); // Strictly capped at last month's rent!
    expect(res.netLastMonthRentPayableToLandlord).toBe(0);
  });

  it("should exempt monthly rent <= ₹50,000", () => {
    const res = evaluateSection194ibRentTds({
      monthlyRentAmount: 50000,
      monthsOccupiedInFy: 12,
      deductionDateIso: "2025-03-31",
      hasValidLandlordPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.finalTdsToDeduct).toBe(0);
    expect(res.netLastMonthRentPayableToLandlord).toBe(50000);
  });
});

