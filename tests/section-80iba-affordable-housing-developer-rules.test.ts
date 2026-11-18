import { calculateSection80ibaDeveloperHoliday } from "../lib/section80ibaAffordableHousingDeveloperRules";

describe("Feature 355: Section 80-IBA Affordable Housing Developer 100% Tax Holiday", () => {
  it("approves 100% deduction for metro project meeting plot, carpet, and commercial caps", () => {
    const res = calculateSection80ibaDeveloperHoliday({
      cityCategory: "METRO_CITIES",
      plotSizeSquareMetres: 1500, // >= 1000 sq.m
      maxCarpetAreaOfAnyUnitSquareMetres: 58, // <= 60 sq.m
      totalBuiltUpAreaSquareMetres: 10000,
      commercialBuiltUpAreaSquareMetres: 250, // 2.5% <= 3.0%
      isCompletedWithin5Years: true,
      projectProfits: 50000000, // 5 Crores
      developerCorporateTaxRatePercent: 25,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deduction100PercentAllowed).toBe(50000000);
    expect(res.taxableDeveloperProfits).toBe(0);
    expect(res.taxSaved).toBe(12500000); // 25% of 5 Cr
    expect(res.isDeemedTaxClawbackTriggered).toBe(false);
  });

  it("triggers deemed income clawback if not completed within 5 years", () => {
    const res = calculateSection80ibaDeveloperHoliday({
      cityCategory: "METRO_CITIES",
      plotSizeSquareMetres: 1500,
      maxCarpetAreaOfAnyUnitSquareMetres: 58,
      totalBuiltUpAreaSquareMetres: 10000,
      commercialBuiltUpAreaSquareMetres: 200,
      isCompletedWithin5Years: false, // Breach!
      projectProfits: 50000000,
      developerCorporateTaxRatePercent: 25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isDeemedTaxClawbackTriggered).toBe(true);
    expect(res.deduction100PercentAllowed).toBe(0);
  });

  it("disqualifies non-metro project if carpet area exceeds 90 sq.m", () => {
    const res = calculateSection80ibaDeveloperHoliday({
      cityCategory: "NON_METRO_CITIES",
      plotSizeSquareMetres: 2500, // >= 2000
      maxCarpetAreaOfAnyUnitSquareMetres: 95, // > 90 sq.m
      totalBuiltUpAreaSquareMetres: 12000,
      commercialBuiltUpAreaSquareMetres: 100,
      isCompletedWithin5Years: true,
      projectProfits: 40000000,
      developerCorporateTaxRatePercent: 25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isCarpetAreaCompliant).toBe(false);
    expect(res.deduction100PercentAllowed).toBe(0);
  });
});
