import { calculateSection194rPerquisiteTds } from "../lib/section194rPerquisiteTds";

describe("Section 194R Business Benefits TDS Sentinel (Feature 201)", () => {
  it("should exempt sales discounts and cash rebates from Section 194R", () => {
    const res = calculateSection194rPerquisiteTds({
      recipientName: "Retail Dealer A",
      isIndividualOrHufBusinessPayerExceedingTurnoverLimit: true,
      aggregateValueInFy: 150000,
      benefitType: "SALES_DISCOUNT_OR_CASH_REBATE",
      recipientHasPan: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isExcludedFrom194r).toBe(true);
    expect(res.tdsAmountToDeductOrPay).toBe(0);
  });

  it("should exempt when aggregate benefits in FY are under ₹20,000", () => {
    const res = calculateSection194rPerquisiteTds({
      recipientName: "Distributor B",
      isIndividualOrHufBusinessPayerExceedingTurnoverLimit: true,
      aggregateValueInFy: 18000,
      benefitType: "FREE_ELECTRONIC_OR_VEHICLE_GIFT",
      recipientHasPan: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmountToDeductOrPay).toBe(0);
  });

  it("should calculate 10% TDS on dealer incentive trip exceeding ₹20,000", () => {
    const res = calculateSection194rPerquisiteTds({
      recipientName: "Top Performer C",
      isIndividualOrHufBusinessPayerExceedingTurnoverLimit: true,
      aggregateValueInFy: 100000,
      benefitType: "DEALER_INCENTIVE_TRIP_OR_EVENT",
      recipientHasPan: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(10);
    expect(res.tdsAmountToDeductOrPay).toBe(10000);
  });

  it("should deduct 20% penal TDS if recipient lacks PAN", () => {
    const res = calculateSection194rPerquisiteTds({
      recipientName: "Influencer D",
      isIndividualOrHufBusinessPayerExceedingTurnoverLimit: true,
      aggregateValueInFy: 50000,
      benefitType: "SOCIAL_MEDIA_INFLUENCER_PRODUCT_RETAINED",
      recipientHasPan: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.tdsAmountToDeductOrPay).toBe(10000); // 20% of 50,000
  });
});
