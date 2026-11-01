import { evaluateDisabilityTaxDeduction } from "../lib/disabilitySection80uVs80dd";

describe("Section 80U vs 80DD Disability Deductions (Feature 199)", () => {
  it("should calculate flat ₹75,000 for regular disability (40-79%) under 80U", () => {
    const res = evaluateDisabilityTaxDeduction({
      claimType: "SELF_SECTION_80U",
      severity: "DISABILITY_40_TO_79",
      hasForm10iaCertificate: true,
      isAlsoClaiming80ddForSamePerson: false,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80U");
    expect(res.statutoryFlatDeduction).toBe(75000);
    expect(res.isFlatDeductionIrrespectiveOfExpenses).toBe(true);
  });

  it("should calculate flat ₹1,25,000 for severe disability (80%+) under 80DD", () => {
    const res = evaluateDisabilityTaxDeduction({
      claimType: "DEPENDENT_SECTION_80DD",
      severity: "SEVERE_80_AND_ABOVE",
      hasForm10iaCertificate: true,
      isAlsoClaiming80ddForSamePerson: false,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80DD");
    expect(res.statutoryFlatDeduction).toBe(125000);
  });

  it("should block double-dipping when 80U and 80DD are claimed for same person", () => {
    const res = evaluateDisabilityTaxDeduction({
      claimType: "SELF_SECTION_80U",
      severity: "SEVERE_80_AND_ABOVE",
      hasForm10iaCertificate: true,
      isAlsoClaiming80ddForSamePerson: true,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.conflictDetected).toBe(true);
    expect(res.statutoryFlatDeduction).toBe(0);
  });

  it("should reject if disability level is under 40%", () => {
    const res = evaluateDisabilityTaxDeduction({
      claimType: "SELF_SECTION_80U",
      severity: "MILD_UNDER_40",
      hasForm10iaCertificate: true,
      isAlsoClaiming80ddForSamePerson: false,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.statutoryFlatDeduction).toBe(0);
  });

  it("should reject if Form 10-IA certificate is missing", () => {
    const res = evaluateDisabilityTaxDeduction({
      claimType: "DEPENDENT_SECTION_80DD",
      severity: "DISABILITY_40_TO_79",
      hasForm10iaCertificate: false,
      isAlsoClaiming80ddForSamePerson: false,
    });
    expect(res.isDeductionAllowed).toBe(false);
  });
});
