import {
  evaluateSgbRbiPrematureRedemption,
  SGB_MIN_PREMATURE_MONTHS,
  SGB_PERMITTED_EXIT_MONTHS,
} from "../lib/sgbRbiPrematureRedemptionRules";

describe("Feature 302: Sovereign Gold Bond (SGB) Premature RBI Buyback Window Rules", () => {
  it("should approve premature redemption at Month 60 with 100% tax exemption under Section 47(viic)", () => {
    const res = evaluateSgbRbiPrematureRedemption({
      holdingMonthsElapsed: 60, // 5 years completed
      quantityGrams: 50,
      ibjaDay1ClosingPricePerGram: 7200,
      ibjaDay2ClosingPricePerGram: 7250,
      ibjaDay3ClosingPricePerGram: 7210, // Avg = 7220
      daysPriorToCouponSubmitted: 14, // > 10 days
      originalIssuePricePerGram: 4500,
      isIndividualInvestor: true,
    });

    expect(res.isEligibleForRbiPrematureRedemption).toBe(true);
    expect(res.rbiBenchmarkRedemptionPricePerGram).toBe(7220);
    expect(res.grossRedemptionPayout).toBe(7220 * 50); // 3,61,000
    expect(res.totalCapitalGains).toBe((7220 - 4500) * 50); // 1,36,000
    expect(res.isCapitalGainTaxExemptUnder47viic).toBe(true);
    expect(res.disqualificationReasons.length).toBe(0);
  });

  it("should deny early exit before 5 years (under 60 months)", () => {
    const res = evaluateSgbRbiPrematureRedemption({
      holdingMonthsElapsed: 48, // 4 years
      quantityGrams: 20,
      ibjaDay1ClosingPricePerGram: 7000,
      ibjaDay2ClosingPricePerGram: 7000,
      ibjaDay3ClosingPricePerGram: 7000,
      daysPriorToCouponSubmitted: 15,
      originalIssuePricePerGram: 4500,
      isIndividualInvestor: true,
    });

    expect(res.isEligibleForRbiPrematureRedemption).toBe(false);
    expect(res.isEligibleHoldingPeriod).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("only after 5 years"))).toBe(true);
  });

  it("should deny early exit if notice submitted less than 10 days before coupon date", () => {
    const res = evaluateSgbRbiPrematureRedemption({
      holdingMonthsElapsed: 66,
      quantityGrams: 25,
      ibjaDay1ClosingPricePerGram: 7100,
      ibjaDay2ClosingPricePerGram: 7100,
      ibjaDay3ClosingPricePerGram: 7100,
      daysPriorToCouponSubmitted: 5, // < 10 days
      originalIssuePricePerGram: 4500,
      isIndividualInvestor: true,
    });

    expect(res.isEligibleForRbiPrematureRedemption).toBe(false);
    expect(res.isSufficientNoticeGiven).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("at least 10 days"))).toBe(true);
  });
});

