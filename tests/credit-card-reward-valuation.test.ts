import { calculateRewardValuation, SUPPORTED_CARDS } from "../lib/creditCardRewardValuation";

describe("Feature 55: Credit Card Reward Points to Air Miles & Luxury Hotel Arbitrage", () => {
  it("calculates Axis Atlas EDGE Miles arbitrage to Accor ALL", () => {
    // 25,000 EDGE Miles on Axis Atlas
    const report = calculateRewardValuation("axis_atlas", 25000);

    expect(report.cashbackValue).toBe(12500); // 25k * 0.50
    expect(report.airMilesValue).toBe(50000); // 25k * 2.00
    expect(report.luxuryHotelValue).toBe(90000); // 25k * 3.60
    expect(report.optimalRedemptionValue).toBe(90000);
    expect(report.arbitrageGainVsCashback).toBe(77500); // 90000 - 12500
    expect(report.arbitrageMultiplier).toBe(7.2); // 90000 / 12500
    expect(report.recommendation).toContain("Peak Arbitrage");
  });

  it("calculates HDFC Infinia 1:1 SmartBuy Flights/Hotels redemption", () => {
    // 50,000 Infinia Reward Points
    const report = calculateRewardValuation("hdfc_infinia", 50000);

    expect(report.cashbackValue).toBe(15000); // 50k * 0.30
    expect(report.catalogValue).toBe(25000); // 50k * 0.50
    expect(report.airMilesValue).toBe(50000); // 50k * 1.00
    expect(report.optimalRedemptionValue).toBe(50000);
    expect(report.arbitrageGainVsCashback).toBe(35000);
  });

  it("handles fallback to default card on unknown id", () => {
    const report = calculateRewardValuation("unknown_card", 10000);
    expect(report.card.id).toBe(SUPPORTED_CARDS[0].id);
  });
});

