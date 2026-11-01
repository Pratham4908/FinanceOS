import {
  computeBullionPortfolio,
  CURRENT_SPOT_PRICES,
  DEFAULT_BULLION_HOLDINGS,
  BullionHoldingItem,
} from "../lib/bullionTracker";

describe("Feature 33: Digital Gold & Silver Bullion Vault Tracker", () => {
  it("calculates total gold and silver weight in grams accurately", () => {
    const portfolio = computeBullionPortfolio(DEFAULT_BULLION_HOLDINGS);

    // b1 (10g) + b2 (15g) + b3 (8g) = 33g gold
    expect(portfolio.totalGoldGrams).toBe(33);

    // b4 = 500g silver
    expect(portfolio.totalSilverGrams).toBe(500);
  });

  it("evaluates current valuation and positive P&L gain accurately", () => {
    const portfolio = computeBullionPortfolio(DEFAULT_BULLION_HOLDINGS, CURRENT_SPOT_PRICES);

    expect(portfolio.totalCurrentValue).toBeGreaterThan(portfolio.totalInvestedCost);
    expect(portfolio.totalProfitLoss).toBeGreaterThan(0);
    expect(portfolio.pnlPercentage).toBeGreaterThan(0);
  });

  it("calculates progress towards gold accumulation milestone target", () => {
    const portfolio = computeBullionPortfolio(DEFAULT_BULLION_HOLDINGS, CURRENT_SPOT_PRICES, 50);

    // 33g / 50g = 66%
    expect(portfolio.goldTargetGrams).toBe(50);
    expect(portfolio.goldTargetProgressPercent).toBe(66);
  });
});

