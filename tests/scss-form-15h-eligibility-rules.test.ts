import {
  evaluateScssForm15hEligibility,
  SENIOR_CITIZEN_MIN_AGE,
  SEC_194A_SENIOR_THRESHOLD,
} from "../lib/scssForm15hEligibilityRules";

describe("Feature 301: SCSS TDS Waiver - Form 15H & Rule 29C Validation Engine", () => {
  it("should approve Form 15H when final tax is NIL after Section 87A rebate", () => {
    const res = evaluateScssForm15hEligibility({
      ageYears: 65,
      isResident: true,
      annualScssInterestEarned: 246000, // ₹30L @ 8.2%
      otherTaxableIncome: 200000, // Total = ₹4,46,000 (within 5L)
      chapter6aDeductions: 50000, // 80TTB
      taxRegime: "OLD_REGIME",
      hasValidPan: true,
    });

    expect(res.isSeniorCitizen).toBe(true);
    expect(res.isForm15hEligible).toBe(true);
    expect(res.netFinalTaxLiability).toBe(0);
    expect(res.isTdsWaiverApproved).toBe(true);
    expect(res.tdsSavedAmount).toBe(24600); // 10% of 2,46,000
  });

  it("should disqualify Form 15H if applicant is below 60 years of age", () => {
    const res = evaluateScssForm15hEligibility({
      ageYears: 58, // < 60
      isResident: true,
      annualScssInterestEarned: 100000,
      otherTaxableIncome: 0,
      chapter6aDeductions: 50000,
      taxRegime: "OLD_REGIME",
      hasValidPan: true,
    });

    expect(res.isForm15hEligible).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("must be 60 years or older"))).toBe(true);
  });

  it("should disqualify Form 15H if estimated tax is positive", () => {
    const res = evaluateScssForm15hEligibility({
      ageYears: 68,
      isResident: true,
      annualScssInterestEarned: 246000,
      otherTaxableIncome: 900000, // High income
      chapter6aDeductions: 150000,
      taxRegime: "OLD_REGIME",
      hasValidPan: true,
    });

    expect(res.isForm15hEligible).toBe(false);
    expect(res.netFinalTaxLiability).toBeGreaterThan(0);
    expect(res.disqualificationReasons.some((r) => r.includes("must be exactly NIL"))).toBe(true);
  });

  it("should disqualify Form 15H for Non-Residents", () => {
    const res = evaluateScssForm15hEligibility({
      ageYears: 70,
      isResident: false, // NRI
      annualScssInterestEarned: 150000,
      otherTaxableIncome: 0,
      chapter6aDeductions: 0,
      taxRegime: "OLD_REGIME",
      hasValidPan: true,
    });

    expect(res.isForm15hEligible).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("Resident individuals"))).toBe(true);
  });
});

