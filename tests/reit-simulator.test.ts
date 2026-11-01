import { compareReitVsPhysicalProperty, POPULAR_INDIAN_REITS } from "../lib/reitSimulator";

describe("Feature 67: Real Estate REITs vs Physical Property Simulator", () => {
  it("compares ₹25 Lakhs in commercial REITs vs physical residential purchase over 5 years", () => {
    const report = compareReitVsPhysicalProperty(2500000, 5);

    expect(report.capitalAmountInr).toBe(2500000);
    expect(report.tenureYears).toBe(5);

    // REIT: 7.3% yield gives ~₹1.82L/yr cash flow
    expect(report.reitPortfolio.annualCashDistributionInr).toBeGreaterThan(175000);
    expect(report.reitPortfolio.quarterlyPayoutInr).toBeGreaterThan(43000);
    expect(report.reitPortfolio.totalCashReceivedOverTenureInr).toBeGreaterThan(900000);
    expect(report.reitPortfolio.liquidityTimeframe).toContain("Instant");

    // Physical Property:
    // Stamp duty loss ~1.5L upfront
    expect(report.physicalProperty.stampDutyAndRegistrationLostInr).toBe(150000);
    expect(report.physicalProperty.annualNetRentalIncomeInr).toBeLessThan(60000);
    expect(report.reitCashFlowAdvantageInr).toBeGreaterThan(600000); // Massive cash flow lead!
    expect(report.verdict).toContain("REIT Arbitrage");
  });

  it("exports supported top Indian REITs with valid metrics", () => {
    expect(POPULAR_INDIAN_REITS.length).toBeGreaterThanOrEqual(4);
    const nexus = POPULAR_INDIAN_REITS.find((r) => r.id === "nexus");
    expect(nexus?.distributionYieldPct).toBeGreaterThan(7.0);
  });
});

