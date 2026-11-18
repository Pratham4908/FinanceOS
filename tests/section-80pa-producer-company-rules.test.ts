import {
  calculateSection80paTaxHoliday,
  SECTION_80PA_TURNOVER_CAP,
} from "../lib/section80paProducerCompanyRules";

describe("Feature 353: Section 80PA Producer Companies (FPO) 100% Tax Holiday", () => {
  it("grants 100% deduction on member agricultural profits within ₹100 Crore turnover", () => {
    const res = calculateSection80paTaxHoliday({
      isProducerCompanyUnderCompaniesAct: true,
      totalTurnoverInPreviousYear: 450000000, // 45 Crores (< 100 Cr)
      eligibleMemberAgriProfits: 60000000, // 6 Crores
      nonEligibleOtherBusinessProfits: 5000000, // 50 Lakhs
      yearsSinceCommencement: 3,
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(true);
    expect(res.eligibleProfits100PercentExempt).toBe(60000000);
    expect(res.taxableNonEligibleProfits).toBe(5000000);
    expect(res.taxSaved).toBe(13200000); // 22% of 6 Cr
    expect(res.effectiveTaxLiability).toBe(1100000); // 22% of 50 Lakhs
  });

  it("disqualifies producer company if turnover reaches or exceeds ₹100 Crores", () => {
    const res = calculateSection80paTaxHoliday({
      isProducerCompanyUnderCompaniesAct: true,
      totalTurnoverInPreviousYear: 1050000000, // 105 Crores (> 100 Cr)
      eligibleMemberAgriProfits: 80000000,
      nonEligibleOtherBusinessProfits: 0,
      yearsSinceCommencement: 2,
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isWithin100CroreTurnoverCap).toBe(false);
    expect(res.eligibleProfits100PercentExempt).toBe(0);
    expect(res.taxSaved).toBe(0);
  });

  it("disqualifies entity if 5-year holiday duration has elapsed", () => {
    const res = calculateSection80paTaxHoliday({
      isProducerCompanyUnderCompaniesAct: true,
      totalTurnoverInPreviousYear: 300000000,
      eligibleMemberAgriProfits: 40000000,
      nonEligibleOtherBusinessProfits: 0,
      yearsSinceCommencement: 6, // > 5 years
      corporateTaxRatePercent: 22,
    });

    expect(res.isEligible).toBe(false);
    expect(res.isWithin5YearHolidayWindow).toBe(false);
  });
});
