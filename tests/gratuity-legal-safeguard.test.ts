import { evaluateGratuityLegalSafeguard } from "../lib/gratuityLegalSafeguard";

describe("Gratuity Section 4(6) Forfeiture & 7(3A) Penal Interest Safeguard", () => {
  it("calculates 10% statutory delayed interest when employer delays payout past 30 days", () => {
    const report = evaluateGratuityLegalSafeguard({
      lastDrawnMonthlyBasicPlusDa: 100000,
      completedYearsOfService: 10,
      daysDelayedBeyond30Days: 90, // 3 months delayed
      disputeReason: "regular_separation",
    });

    // Gratuity = (15 * 100k * 10) / 26 = 576,923
    expect(report.statutoryGratuityPayableInr).toBe(576923);
    expect(report.delayedPaymentInterestRatePct).toBe(10);
    // 10% annual interest for 90 days on ~5.77L is approx ₹14,200
    expect(report.delayedInterestPayableByEmployerInr).toBeGreaterThan(14000);
    expect(report.isForfeitureLegallyPermitted).toBe(false);
    expect(report.legalNoticeAdvice).toContain("Section 7(3A)");
  });

  it("restricts forfeiture strictly to quantified property damage", () => {
    const report = evaluateGratuityLegalSafeguard({
      lastDrawnMonthlyBasicPlusDa: 80000,
      completedYearsOfService: 8,
      daysDelayedBeyond30Days: 0,
      disputeReason: "willful_damage",
      estimatedPropertyDamageInr: 50000,
    });

    expect(report.isForfeitureLegallyPermitted).toBe(true);
    expect(report.allowableForfeitureAmountInr).toBe(50000);
  });
});

