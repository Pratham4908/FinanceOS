import { calculateSection80ggaDeduction } from "../lib/section80ggaResearchDonation";

describe("Section 80GGA Scientific Research Donation Deduction (Feature 209)", () => {
  it("should reject claim if taxpayer has business/profession income (PGBP)", () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessOrProfessionalIncome: true,
      donationAmount: 50000,
      paymentMode: "ELECTRONIC_BANK_TRANSFER",
      targetInstitution: "APPROVED_SCIENTIFIC_RESEARCH_ASSOCIATION",
      isInstitutionApprovalValidInFy: true,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.eligibleDeductionAmount).toBe(0);
    expect(res.ineligibilityReason).toContain("PGBP");
  });

  it("should disallow deduction if cash donation exceeds ₹2,000", () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessOrProfessionalIncome: false,
      donationAmount: 5000,
      paymentMode: "CASH",
      targetInstitution: "APPROVED_RURAL_DEVELOPMENT_FUND",
      isInstitutionApprovalValidInFy: true,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.ineligibilityReason).toContain("exceeding ₹2000 paid in cash");
  });

  it("should allow 100% deduction for approved research institution paid via electronic transfer", () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessOrProfessionalIncome: false,
      donationAmount: 100000,
      paymentMode: "ELECTRONIC_BANK_TRANSFER",
      targetInstitution: "APPROVED_SCIENTIFIC_RESEARCH_ASSOCIATION",
      isInstitutionApprovalValidInFy: true,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.statutoryDeductionPercentage).toBe(100);
    expect(res.eligibleDeductionAmount).toBe(100000);
    expect(res.taxSavedEstimateAt30Pct).toBe(31200);
  });

  it("should allow cash donation within ₹2,000 limit", () => {
    const res = calculateSection80ggaDeduction({
      hasBusinessOrProfessionalIncome: false,
      donationAmount: 2000,
      paymentMode: "CASH",
      targetInstitution: "NATIONAL_URBAN_POVERTY_ERADICATION_FUND",
      isInstitutionApprovalValidInFy: true,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.eligibleDeductionAmount).toBe(2000);
  });
});

