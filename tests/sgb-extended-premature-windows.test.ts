import { evaluateSgbExtendedPrematureRedemption } from "../lib/sgbExtendedPrematureWindows";

describe("SGB Extended Premature Redemption Windows (Feature 206)", () => {
  it("should disallow exit on non-coupon holding dates like 5.3 years", () => {
    const res = evaluateSgbExtendedPrematureRedemption({
      trancheIssueDate: "2018-05-15",
      unitsInGrams: 50,
      issuePricePerGram: 3114,
      ibja3DayAverageGoldPrice: 7600,
      yearsHeldAtRequest: 5.3,
      isRequestWithinCouponNoticeWindow: true,
    });
    expect(res.isEligibleForRbiWindow).toBe(false);
    expect(res.grossGoldRedemptionProceeds).toBe(0);
  });

  it("should disallow if bank notice was not within 10-30 day window", () => {
    const res = evaluateSgbExtendedPrematureRedemption({
      trancheIssueDate: "2018-05-15",
      unitsInGrams: 50,
      issuePricePerGram: 3114,
      ibja3DayAverageGoldPrice: 7600,
      yearsHeldAtRequest: 6.0,
      isRequestWithinCouponNoticeWindow: false,
    });
    expect(res.isEligibleForRbiWindow).toBe(false);
    expect(res.regulatoryNotice).toContain("Notice window lapsed");
  });

  it("should approve redemption on 6th year coupon date (#12) with 0% tax", () => {
    // 50 grams @ 7,600 = 380,000 gold proceeds
    // Issue price: 3,114. Semi-annual coupon = 50 * 3114 * 2.5% * 0.5 = 1,946
    const res = evaluateSgbExtendedPrematureRedemption({
      trancheIssueDate: "2018-05-15",
      unitsInGrams: 50,
      issuePricePerGram: 3114,
      ibja3DayAverageGoldPrice: 7600,
      yearsHeldAtRequest: 6.0,
      isRequestWithinCouponNoticeWindow: true,
    });
    expect(res.isEligibleForRbiWindow).toBe(true);
    expect(res.couponNumber).toBe(12);
    expect(res.grossGoldRedemptionProceeds).toBe(380000);
    expect(res.semiAnnualCouponInterestPaid).toBe(1946);
    expect(res.totalCashSettlement).toBe(381946);
    expect(res.capitalGainsTaxRate).toBe(0);
    expect(res.capitalGainsTaxPayable).toBe(0);
    expect(res.totalCapitalGainsExempted).toBe(380000 - 155700);
  });

  it("should approve redemption on 7.5th year coupon date (#15) with 0% tax", () => {
    const res = evaluateSgbExtendedPrematureRedemption({
      trancheIssueDate: "2016-11-17",
      unitsInGrams: 100,
      issuePricePerGram: 3001,
      ibja3DayAverageGoldPrice: 7800,
      yearsHeldAtRequest: 7.5,
      isRequestWithinCouponNoticeWindow: true,
    });
    expect(res.isEligibleForRbiWindow).toBe(true);
    expect(res.couponNumber).toBe(15);
    expect(res.grossGoldRedemptionProceeds).toBe(780000);
    expect(res.capitalGainsTaxRate).toBe(0);
  });
});

