import { evaluatePoliticalContributionDeduction } from "../lib/politicalContributionSection80ggb80ggc";

describe("Section 80GGB & 80GGC Political Contribution Deduction (Feature 213)", () => {
  it("should completely disqualify cash contributions from tax deduction", () => {
    const res = evaluatePoliticalContributionDeduction({
      contributorType: "INDIVIDUAL_OR_HUF_OR_FIRM",
      contributionAmount: 10000,
      paymentMode: "CASH",
      isRegisteredPoliticalPartyOrElectoralTrust: true,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.isCashDonationDisqualified).toBe(true);
    expect(res.eligibleDeductionAmount).toBe(0);
  });

  it("should grant 100% deduction under Section 80GGC for individual contributing via electronic transfer", () => {
    const res = evaluatePoliticalContributionDeduction({
      contributorType: "INDIVIDUAL_OR_HUF_OR_FIRM",
      contributionAmount: 50000,
      paymentMode: "ELECTRONIC_BANK_TRANSFER",
      isRegisteredPoliticalPartyOrElectoralTrust: true,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80GGC");
    expect(res.statutoryDeductionPercentage).toBe(100);
    expect(res.eligibleDeductionAmount).toBe(50000);
    expect(res.taxSavedEstimateAt30Pct).toBe(15600);
  });

  it("should grant 100% deduction under Section 80GGB for Indian corporate entity", () => {
    const res = evaluatePoliticalContributionDeduction({
      contributorType: "INDIAN_COMPANY",
      contributionAmount: 1000000,
      paymentMode: "ACCOUNT_PAYEE_CHEQUE",
      isRegisteredPoliticalPartyOrElectoralTrust: true,
    });
    expect(res.isDeductionAllowed).toBe(true);
    expect(res.applicableSection).toBe("SECTION_80GGB");
    expect(res.eligibleDeductionAmount).toBe(1000000);
  });

  it("should reject deduction if party is not registered under Section 29A", () => {
    const res = evaluatePoliticalContributionDeduction({
      contributorType: "INDIVIDUAL_OR_HUF_OR_FIRM",
      contributionAmount: 25000,
      paymentMode: "ELECTRONIC_BANK_TRANSFER",
      isRegisteredPoliticalPartyOrElectoralTrust: false,
    });
    expect(res.isDeductionAllowed).toBe(false);
    expect(res.complianceVerdict).toContain("not registered under Section 29A");
  });
});

