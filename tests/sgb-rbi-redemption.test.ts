import { evaluateSgbRbiRedemption } from "../lib/sgbRbiRedemption";

describe("SGB RBI Premature Redemption Window Calendar", () => {
  it("qualifies a tranche issued 6 years ago for 100% tax-free RBI redemption", () => {
    const report = evaluateSgbRbiRedemption(
      {
        seriesName: "2019-20 Series VI",
        issueDate: "2019-10-30",
        issuePricePerGramInr: 3835,
        currentIbjaRatePerGramInr: 7850,
        gramsHeld: 50,
      },
      "2026-11-01"
    );

    expect(report.isEligibleForRbiPrematureRedemption).toBe(true);
    expect(report.taxLiabilityUnderSection47viicInr).toBe(0);
    expect(report.totalRedemptionProceedsInr).toBe(392500); // 50 * 7850
    expect(report.secondaryExchangeDiscountLossAvoidedInr).toBeGreaterThan(13000); // saves exchange discount
  });

  it("identifies unvested tranche under 5 years", () => {
    const report = evaluateSgbRbiRedemption(
      {
        seriesName: "2023-24 Series II",
        issueDate: "2023-09-15",
        issuePricePerGramInr: 5923,
        currentIbjaRatePerGramInr: 7850,
        gramsHeld: 20,
      },
      "2026-11-01"
    );

    expect(report.isEligibleForRbiPrematureRedemption).toBe(false);
    expect(report.nextRedemptionWindowText).toContain("Premature RBI window opens");
  });
});

