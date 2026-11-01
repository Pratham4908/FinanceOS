import { calculateSection80gga, MAX_CASH_DONATION_80GGA } from "../lib/section80ggaDeduction";

describe("Section 80GGA Scientific Research & Rural Development 100% Tax Deduction", () => {
  it("allows 100% deduction for salaried individual donating to approved research institute", () => {
    const report = calculateSection80gga({
      hasIncomeFromBusinessOrProfession: false,
      donationAmountInr: 50000,
      approvedResearchInstitutionName: "Indian Institute of Science",
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleForDeduction).toBe(true);
    expect(report.eligibleDeductionInr).toBe(50000); // 100% deduction!
    expect(report.annualDirectTaxSavedInr).toBe(15600); // 50k * 31.2%
  });

  it("disallows deduction if taxpayer has business income", () => {
    const report = calculateSection80gga({
      hasIncomeFromBusinessOrProfession: true, // Must claim under Section 35 instead
      donationAmountInr: 50000,
      approvedResearchInstitutionName: "Rural Development Trust",
    });

    expect(report.isEligibleForDeduction).toBe(false);
    expect(report.eligibleDeductionInr).toBe(0);
    expect(report.ineligibilityReason).toContain("strictly for taxpayers who DO NOT have income from business");
  });
});

