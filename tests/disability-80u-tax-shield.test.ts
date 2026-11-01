import { calculateDisabilityTaxShield, DISABILITY_NORMAL_CAP, DISABILITY_SEVERE_CAP } from "../lib/disability80uTaxShield";

describe("Section 80U / 80DD Disability & Dependent Care Tax Shield", () => {
  it("provides flat ₹1,25,000 deduction for severe disability (>=80%)", () => {
    const report = calculateDisabilityTaxShield({
      claimedUnder: "80U_Self",
      disabilityLevel: "severe_80_pct_or_more",
      taxSlabRatePct: 30,
    });

    expect(report.flatStatutoryDeductionInr).toBe(DISABILITY_SEVERE_CAP);
    expect(report.isFlatDeductionIndependentOfSpend).toBe(true);
    expect(report.annualDirectTaxSavedInr).toBe(39000); // 1.25L * 31.2%
    expect(report.medicalCertificateForm).toContain("Form 10-IA");
  });

  it("provides flat ₹75,000 deduction for normal disability (40-79%)", () => {
    const report = calculateDisabilityTaxShield({
      claimedUnder: "80DD_Dependent",
      disabilityLevel: "normal_40_to_79_pct",
      taxSlabRatePct: 20,
    });

    expect(report.flatStatutoryDeductionInr).toBe(DISABILITY_NORMAL_CAP);
    expect(report.annualDirectTaxSavedInr).toBe(Math.round(75000 * 0.208)); // 75k * 20.8% = 15,600
  });
});

