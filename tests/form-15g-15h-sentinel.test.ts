import { evaluateForm15g15hEligibility } from "../lib/form15g15hSentinel";

describe("Senior Citizen Form 15H vs Non-Senior Form 15G Sentinel (Feature 195)", () => {
  it("should approve Form 15G when estimated tax is 0 and interest is under basic exemption limit", () => {
    const res = evaluateForm15g15hEligibility({
      ageYears: 35,
      isResidentIndividualOrHuf: true,
      estimatedTotalTaxableIncome: 0,
      estimatedInterestOrSpecifiedIncome: 240000,
      hasValidPan: true,
      applicableBasicExemptionLimit: 300000,
    });
    expect(res.isEligibleToSubmit).toBe(true);
    expect(res.formType).toBe("FORM_15G");
    expect(res.rejectionReasons.length).toBe(0);
  });

  it("should reject Form 15G if interest exceeds basic exemption limit even if total tax is 0", () => {
    const res = evaluateForm15g15hEligibility({
      ageYears: 40,
      isResidentIndividualOrHuf: true,
      estimatedTotalTaxableIncome: 0,
      estimatedInterestOrSpecifiedIncome: 350000, // Exceeds 300,000
      hasValidPan: true,
      applicableBasicExemptionLimit: 300000,
    });
    expect(res.isEligibleToSubmit).toBe(false);
    expect(res.formType).toBe("NOT_ELIGIBLE");
    expect(res.rejectionReasons[0]).toContain("cannot exceed basic exemption limit");
  });

  it("should approve Form 15H for senior citizen EVEN WHEN interest exceeds basic exemption, if net tax is 0", () => {
    const res = evaluateForm15g15hEligibility({
      ageYears: 68,
      isResidentIndividualOrHuf: true,
      estimatedTotalTaxableIncome: 0,
      estimatedInterestOrSpecifiedIncome: 450000, // Exceeds 300,000, but senior citizen!
      hasValidPan: true,
    });
    expect(res.isEligibleToSubmit).toBe(true);
    expect(res.formType).toBe("FORM_15H");
    expect(res.seniorCitizenPrivilegeApplied).toBe(true);
  });

  it("should reject both forms if PAN is missing", () => {
    const res = evaluateForm15g15hEligibility({
      ageYears: 65,
      isResidentIndividualOrHuf: true,
      estimatedTotalTaxableIncome: 0,
      estimatedInterestOrSpecifiedIncome: 200000,
      hasValidPan: false,
    });
    expect(res.isEligibleToSubmit).toBe(false);
    expect(res.rejectionReasons).toContain("Valid 10-character PAN is mandatory. Without PAN, declaration is invalid and 20% TDS applies.");
  });

  it("should reject if NRI attempts to submit", () => {
    const res = evaluateForm15g15hEligibility({
      ageYears: 30,
      isResidentIndividualOrHuf: false,
      estimatedTotalTaxableIncome: 0,
      estimatedInterestOrSpecifiedIncome: 100000,
      hasValidPan: true,
    });
    expect(res.isEligibleToSubmit).toBe(false);
    expect(res.rejectionReasons[0]).toContain("NRIs and corporate entities cannot submit");
  });
});
