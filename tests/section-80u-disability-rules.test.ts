import {
  calculateSection80uDeduction,
  SECTION_80U_NORMAL_DEDUCTION,
  SECTION_80U_SEVERE_DEDUCTION,
} from "../lib/section80uDisabilityRules";

describe("Feature 352: Section 80U Resident Individual with Disability Flat Deduction", () => {
  it("grants ₹75,000 flat deduction for 40-79% disability", () => {
    const res = calculateSection80uDeduction({
      isResident: true,
      disabilityPercentage: 55,
      hasValidMedicalCertificateForm10Ia: true,
      grossTotalIncome: 1200000,
      isDependentClaimingSection80DdForSamePerson: false,
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligible).toBe(true);
    expect(res.statutoryDeductionAmount).toBe(75000);
    expect(res.effectiveDeductionAllowed).toBe(75000);
    expect(res.annualTaxSaved).toBe(22500); // 30% of 75k
  });

  it("grants ₹1,25,000 flat deduction for severe disability (80%+)", () => {
    const res = calculateSection80uDeduction({
      isResident: true,
      disabilityPercentage: 85,
      hasValidMedicalCertificateForm10Ia: true,
      grossTotalIncome: 1500000,
      isDependentClaimingSection80DdForSamePerson: false,
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligible).toBe(true);
    expect(res.statutoryDeductionAmount).toBe(125000);
    expect(res.effectiveDeductionAllowed).toBe(125000);
    expect(res.annualTaxSaved).toBe(37500);
  });

  it("prevents double deduction if 80DD is already claimed by guardian", () => {
    const res = calculateSection80uDeduction({
      isResident: true,
      disabilityPercentage: 60,
      hasValidMedicalCertificateForm10Ia: true,
      grossTotalIncome: 800000,
      isDependentClaimingSection80DdForSamePerson: true,
      marginalTaxBracketPercent: 20,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isDoubleDeductionConflictWith80Dd).toBe(true);
    expect(res.effectiveDeductionAllowed).toBe(0);
  });
});
