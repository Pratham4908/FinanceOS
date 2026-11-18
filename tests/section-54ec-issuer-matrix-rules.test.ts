import {
  evaluateSection54ecIssuerMatrix,
  SEC_54EC_STATUTORY_MAX_CEILING,
  SEC_54EC_COUPON_RATE,
  NOTIFIED_54EC_ISSUERS,
} from "../lib/section54ecIssuerMatrixRules";

describe("Feature 309: Section 54EC Specified Bond Issuer Matrix Rules", () => {
  it("should evaluate 54EC investment with REC Limited up to ₹50 Lakhs within 6 months", () => {
    const res = evaluateSection54ecIssuerMatrix({
      totalInvestmentAmount: 5000000,
      selectedIssuer: "REC",
      monthsSinceTransferDate: 3, // <= 6 months
      taxpayerMarginalSlabPercent: 30,
    });

    expect(res.isEligibleForSection54EC).toBe(true);
    expect(res.approvedInvestmentAmount).toBe(SEC_54EC_STATUTORY_MAX_CEILING);
    expect(res.issuerDetails.fullName).toContain("REC Limited");
    // 50,00,000 * 5.25% = 2,62,500
    expect(res.annualCouponInterestEarned).toBe(262500);
    expect(res.totalFiveYearCumulativeCoupon).toBe(262500 * 5);
    expect(res.totalPrincipalRedemptionAtYear5).toBe(5000000);
    expect(res.excessAboveFiftyLakhs).toBe(0);
  });

  it("should cap investment at ₹50 Lakhs when user invests ₹60 Lakhs", () => {
    const res = evaluateSection54ecIssuerMatrix({
      totalInvestmentAmount: 6000000,
      selectedIssuer: "NHAI",
      monthsSinceTransferDate: 4,
      taxpayerMarginalSlabPercent: 30,
    });

    expect(res.approvedInvestmentAmount).toBe(5000000);
    expect(res.excessAboveFiftyLakhs).toBe(1000000);
    expect(res.issuerDetails.issuerCode).toBe("NHAI");
  });

  it("should disqualify investment if more than 6 months elapsed since transfer", () => {
    const res = evaluateSection54ecIssuerMatrix({
      totalInvestmentAmount: 3000000,
      selectedIssuer: "PFC",
      monthsSinceTransferDate: 7, // > 6 months
      taxpayerMarginalSlabPercent: 20,
    });

    expect(res.isEligibleForSection54EC).toBe(false);
    expect(res.isWithinSixMonthWindow).toBe(false);
    expect(res.statutoryAdvisory.some((a) => a.includes("within 6 months"))).toBe(true);
  });
});

