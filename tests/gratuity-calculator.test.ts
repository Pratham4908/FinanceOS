import { calculateGratuity, STATUTORY_TAX_FREE_GRATUITY_CAP } from "../lib/gratuityCalculator";

describe("Feature 59: Gratuity & Terminal Separation Benefit Engine", () => {
  it("calculates gratuity for 10 years service with ₹80,000 basic", () => {
    const report = calculateGratuity({
      monthlyBasicPlusDa: 80000,
      completedYears: 10,
      extraMonths: 0,
    });

    expect(report.isEligibleForGratuity).toBe(true);
    // (15 * 80000 * 10) / 26 = 4,61,538
    expect(report.totalGratuityPayable).toBe(461538);
    expect(report.taxFreeGratuityAmount).toBe(461538);
    expect(report.taxableGratuityAmount).toBe(0);
  });

  it("rounds up tenure when extra months >= 6", () => {
    const report = calculateGratuity({
      monthlyBasicPlusDa: 50000,
      completedYears: 4,
      extraMonths: 7, // 4 yrs 7 mo rounds up to 5 yrs => eligible!
    });

    expect(report.effectiveServiceYears).toBe(5);
    expect(report.isEligibleForGratuity).toBe(true);
    expect(report.totalGratuityPayable).toBe(144231); // (15 * 50000 * 5) / 26
  });

  it("enforces ₹20 Lakh tax-free statutory cap", () => {
    const report = calculateGratuity({
      monthlyBasicPlusDa: 300000,
      completedYears: 20,
    });

    // (15 * 300000 * 20) / 26 = 34,61,538
    expect(report.totalGratuityPayable).toBe(3461538);
    expect(report.taxFreeGratuityAmount).toBe(STATUTORY_TAX_FREE_GRATUITY_CAP);
    expect(report.taxableGratuityAmount).toBe(1461538);
  });

  it("returns 0 gratuity if tenure is under 5 years", () => {
    const report = calculateGratuity({
      monthlyBasicPlusDa: 50000,
      completedYears: 3,
      extraMonths: 2,
    });

    expect(report.isEligibleForGratuity).toBe(false);
    expect(report.totalGratuityPayable).toBe(0);
  });
});

