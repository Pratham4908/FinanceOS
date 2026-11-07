import { calculateSgbCleanDirtyPrice } from "../lib/sgbCleanDirtyExchangeYield";

describe("SGB Clean vs Dirty Price Exchange Settlement (Feature 210)", () => {
  it("should calculate exact accrued interest on issue price and dirty settlement price", () => {
    // 50 grams, Issue price = 4,000, Clean price = 7,400, Spot = 7,600, Days held = 73 (73/365 = 0.2 year)
    // Accrued interest per gram = 4,000 * 2.5% * (73 / 365) = 4,000 * 0.025 * 0.2 = 20.00
    // Dirty price = 7,400 + 20 = 7,420
    const res = calculateSgbCleanDirtyPrice({
      unitsGrams: 50,
      issuePricePerGram: 4000,
      exchangeCleanPricePerGram: 7400,
      daysSinceLastSemiAnnualCoupon: 73,
      prevailingIbjaSpotGoldPrice: 7600,
    });
    expect(res.accruedInterestPerGram).toBe(20.0);
    expect(res.dirtyPricePerGram).toBe(7420.0);
    expect(res.totalCleanConsideration).toBe(370000);
    expect(res.totalAccruedInterestPayableToSeller).toBe(1000);
    expect(res.totalDirtySettlementAmount).toBe(371000);
    // Discount to spot: (7400 - 7600)/7600 = -2.63%
    expect(res.discountOrPremiumToIbjaSpotPercent).toBe(-2.63);
    expect(res.arbitrageAdvisory).toContain("Arbitrage Opportunity");
  });

  it("should calculate zero accrued interest on exact coupon date (day 0)", () => {
    const res = calculateSgbCleanDirtyPrice({
      unitsGrams: 10,
      issuePricePerGram: 5000,
      exchangeCleanPricePerGram: 7500,
      daysSinceLastSemiAnnualCoupon: 0,
      prevailingIbjaSpotGoldPrice: 7500,
    });
    expect(res.accruedInterestPerGram).toBe(0);
    expect(res.dirtyPricePerGram).toBe(7500);
    expect(res.totalAccruedInterestPayableToSeller).toBe(0);
    expect(res.discountOrPremiumToIbjaSpotPercent).toBe(0);
  });
});

