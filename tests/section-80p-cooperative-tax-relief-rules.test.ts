import { calculateSection80pTaxRelief } from "../lib/section80pCooperativeTaxReliefRules";

describe("Feature 362: Section 80P Co-Operative Societies 100% Tax Relief Engine", () => {
  it("grants 100% deduction on member credit profits and inter-cooperative interest for PACS", () => {
    const res = calculateSection80pTaxRelief({
      cooperativeCategory: "PRIMARY_AGRI_CREDIT_SOCIETY_PACS",
      isRegisteredCooperativeSociety: true,
      memberPriorityBusinessProfits: 25000000, // 2.5 Cr
      interCooperativeInterestAndDividends: 5000000, // 50 Lakhs
      otherNonPriorityBusinessProfits: 40000,
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(true);
    expect(res.memberPriorityProfitsDeduction).toBe(25000000);
    expect(res.interCooperativeInvestmentDeduction).toBe(5000000);
    expect(res.generalExemptionDeduction).toBe(40000);
    expect(res.residualTaxableIncome).toBe(0);
    expect(res.taxSaved).toBe(6608800); // 22% of 30.04L
  });

  it("excludes commercial urban cooperative banks under Section 80P(4)", () => {
    const res = calculateSection80pTaxRelief({
      cooperativeCategory: "COMMERCIAL_URBAN_COOPERATIVE_BANK",
      isRegisteredCooperativeSociety: true,
      memberPriorityBusinessProfits: 40000000,
      interCooperativeInterestAndDividends: 0,
      otherNonPriorityBusinessProfits: 0,
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(false);
    expect(res.totalApprovedSection80pDeduction).toBe(0);
    expect(res.effectiveTaxLiability).toBe(8800000); // 22% of 4 Cr
  });
});
