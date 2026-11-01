import { evaluateSgb5thYearRbiExit } from "../lib/sgb5thYearRbiExit";

describe("SGB 5th Year RBI Premature Redemption Exit (Feature 190)", () => {
  it("should disallow RBI redemption window if held for under 5 years", () => {
    const res = evaluateSgb5thYearRbiExit({
      issueDate: "2021-06-01",
      requestDate: "2024-06-01", // 3 years
      unitsInGrams: 50,
      issuePricePerGram: 4889,
      ibja3DayAveragePrice: 7500,
      isSubmittedToBankPriorWindow: true,
    });
    expect(res.isEligibleForRbiWindow).toBe(false);
    expect(res.grossRedemptionProceeds).toBe(0);
  });

  it("should disallow if bank notice was not submitted prior to coupon window", () => {
    const res = evaluateSgb5thYearRbiExit({
      issueDate: "2018-10-01",
      requestDate: "2024-10-01", // 6 years
      unitsInGrams: 50,
      issuePricePerGram: 3146,
      ibja3DayAveragePrice: 7600,
      isSubmittedToBankPriorWindow: false,
    });
    expect(res.isEligibleForRbiWindow).toBe(false);
  });

  it("should approve 100% tax-exempt redemption when >= 5 years and notice given", () => {
    const res = evaluateSgb5thYearRbiExit({
      issueDate: "2019-10-15",
      requestDate: "2024-10-15", // 5 years
      unitsInGrams: 100,
      issuePricePerGram: 3833,
      ibja3DayAveragePrice: 7750,
      isSubmittedToBankPriorWindow: true,
    });
    expect(res.isEligibleForRbiWindow).toBe(true);
    expect(res.redemptionPricePerGram).toBe(7750);
    expect(res.grossRedemptionProceeds).toBe(775000);
    expect(res.capitalGainsTaxRate).toBe(0);
    expect(res.capitalGainsTaxPayable).toBe(0);
    expect(res.netDisbursementToBank).toBe(775000);
    expect(res.capitalGainPerGram).toBe(3917);
    expect(res.totalCapitalGains).toBe(391700);
  });
});
