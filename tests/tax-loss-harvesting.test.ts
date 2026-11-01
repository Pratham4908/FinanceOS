import {
  evaluateTaxLossHarvesting,
  PortfolioHolding,
  STCG_RATE,
  LTCG_RATE,
} from "../lib/taxLossHarvesting";

describe("Feature 41: Tax Loss Harvesting Engine & Capital Gains Ledger", () => {
  it("calculates short-term and long-term tax loss harvesting candidates correctly", () => {
    const today = new Date("2026-11-01T00:00:00Z");

    const sampleHoldings: PortfolioHolding[] = [
      {
        id: "h1",
        symbol: "TCS",
        name: "Tata Consultancy Services",
        quantity: 10,
        buyPrice: 3500,
        currentPrice: 4200, // +7000 gain
        purchaseDate: "2025-01-15T00:00:00Z", // >365 days -> LTCG
        assetType: "equity",
      },
      {
        id: "h2",
        symbol: "PAYTM",
        name: "One97 Communications",
        quantity: 100,
        buyPrice: 900,
        currentPrice: 650, // -25,000 loss
        purchaseDate: "2026-06-01T00:00:00Z", // <365 days -> STCG (20%)
        assetType: "equity",
      },
      {
        id: "h3",
        symbol: "HDFCBANK",
        name: "HDFC Bank Ltd",
        quantity: 50,
        buyPrice: 1700,
        currentPrice: 1500, // -10,000 loss
        purchaseDate: "2024-05-10T00:00:00Z", // >365 days -> LTCG (12.5%)
        assetType: "equity",
      },
    ];

    const report = evaluateTaxLossHarvesting(sampleHoldings, today);

    expect(report.totalUnrealizedGains).toBe(7000);
    expect(report.totalUnrealizedLosses).toBe(35000);
    expect(report.candidates.length).toBe(2);

    // PAYTM: STCL of 25,000 @ 20% = 5,000
    // HDFCBANK: LTCL of 10,000 @ 12.5% = 1,250
    // Total estimated tax savings = 6,250
    expect(report.estimatedTaxSavings).toBe(6250);

    const paytm = report.candidates.find((c) => c.holding.symbol === "PAYTM");
    expect(paytm?.isLongTerm).toBe(false);
    expect(paytm?.estimatedTaxSavings).toBe(5000);

    const hdfc = report.candidates.find((c) => c.holding.symbol === "HDFCBANK");
    expect(hdfc?.isLongTerm).toBe(true);
    expect(hdfc?.estimatedTaxSavings).toBe(1250);
  });

  it("handles portfolio with only gains gracefully", () => {
    const profitableHoldings: PortfolioHolding[] = [
      {
        id: "h-profit",
        symbol: "RELIANCE",
        name: "Reliance Industries",
        quantity: 20,
        buyPrice: 2400,
        currentPrice: 3000,
        purchaseDate: "2025-03-01T00:00:00Z",
        assetType: "equity",
      },
    ];

    const report = evaluateTaxLossHarvesting(profitableHoldings);
    expect(report.totalHarvestableLoss).toBe(0);
    expect(report.estimatedTaxSavings).toBe(0);
    expect(report.candidates.length).toBe(0);
    expect(report.recommendation).toContain("optimally harvested");
  });
});

