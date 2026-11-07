import {
  evaluateDisabilityDeduction,
  SEC_80_FLAT_DISABILITY_DEDUCTION,
  SEC_80_FLAT_SEVERE_DISABILITY_DEDUCTION,
} from "../lib/section80u80ddDisabilityDeductionRules";

describe("Feature 292: Section 80U / 80DD Flat Disability Deduction Rules", () => {
  it("should grant flat ₹75,000 deduction for disability between 40% and 79%", () => {
    const res = evaluateDisabilityDeduction({
      claimType: "SECTION_80U_SELF",
      severity: "DISABILITY_40_TO_79",
      hasValidForm10IA: true,
      isResidentAssessee: true,
      actualMedicalExpenditureIncurred: 12000, // actual expense does not limit flat deduction
    });

    expect(res.isDeductionAllowed).toBe(true);
    expect(res.statutoryDeductionAmount).toBe(SEC_80_FLAT_DISABILITY_DEDUCTION);
    expect(res.form10IAStatus).toBe("VALID");
    expect(res.doubleClaimConflictDetected).toBe(false);
  });

  it("should grant flat ₹1,25,000 deduction for severe disability 80%+", () => {
    const res = evaluateDisabilityDeduction({
      claimType: "SECTION_80DD_DEPENDENT",
      severity: "SEVERE_DISABILITY_80_PLUS",
      hasValidForm10IA: true,
      isResidentAssessee: true,
      isDependentAlsoClaiming80UForSelf: false,
    });

    expect(res.isDeductionAllowed).toBe(true);
    expect(res.statutoryDeductionAmount).toBe(SEC_80_FLAT_SEVERE_DISABILITY_DEDUCTION);
  });

  it("should deny Section 80DD claim if dependent has claimed 80U for self", () => {
    const res = evaluateDisabilityDeduction({
      claimType: "SECTION_80DD_DEPENDENT",
      severity: "SEVERE_DISABILITY_80_PLUS",
      hasValidForm10IA: true,
      isResidentAssessee: true,
      isDependentAlsoClaiming80UForSelf: true, // Conflict
    });

    expect(res.isDeductionAllowed).toBe(false);
    expect(res.statutoryDeductionAmount).toBe(0);
    expect(res.doubleClaimConflictDetected).toBe(true);
    expect(res.disqualificationReason).toContain("Proviso to Section 80DD(1)");
  });

  it("should deny deduction if Form 10-IA certificate is missing or invalid", () => {
    const res = evaluateDisabilityDeduction({
      claimType: "SECTION_80U_SELF",
      severity: "DISABILITY_40_TO_79",
      hasValidForm10IA: false,
      isResidentAssessee: true,
    });

    expect(res.isDeductionAllowed).toBe(false);
    expect(res.form10IAStatus).toBe("MISSING_OR_EXPIRED");
  });

  it("should deny deduction if disability is less than 40%", () => {
    const res = evaluateDisabilityDeduction({
      claimType: "SECTION_80U_SELF",
      severity: "MILD_UNDER_40",
      hasValidForm10IA: true,
      isResidentAssessee: true,
    });

    expect(res.isDeductionAllowed).toBe(false);
    expect(res.disqualificationReason).toContain("under 40%");
  });
});

