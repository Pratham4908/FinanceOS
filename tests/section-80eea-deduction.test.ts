import { calculateSection80eeaDeduction } from "../lib/section80eeaDeduction";

describe("Section 80EEA First-Time Home Buyer Tax Shield", () => {
  it("claims full ₹3.5 Lakhs deduction when interest is ₹3.5L and property meets criteria", () => {
    const report = calculateSection80eeaDeduction({
      annualInterestPaidInr: 360000,
      propertyStampDutyValueInr: 4200000,
      isFirstTimeHomeBuyer: true,
      loanSanctionYear: 2021,
      taxSlabRatePct: 30,
    });

    expect(report.isEligible80eea).toBe(true);
    expect(report.section24bInterestDeductionInr).toBe(200000);
    expect(report.section80eeaInterestDeductionInr).toBe(150000);
    expect(report.totalHomeLoanInterestDeductionInr).toBe(350000);
    expect(report.annualTaxSavedInr).toBeGreaterThan(100000); // ~₹1,09,200 saved!
  });

  it("disallows 80EEA if property stamp duty value exceeds ₹45 Lakhs", () => {
    const report = calculateSection80eeaDeduction({
      annualInterestPaidInr: 300000,
      propertyStampDutyValueInr: 5500000,
      isFirstTimeHomeBuyer: true,
      loanSanctionYear: 2020,
    });

    expect(report.isEligible80eea).toBe(false);
    expect(report.section24bInterestDeductionInr).toBe(200000);
    expect(report.section80eeaInterestDeductionInr).toBe(0);
    expect(report.totalHomeLoanInterestDeductionInr).toBe(200000);
    expect(report.ineligibleReason).toContain("exceeds ₹45 Lakhs");
  });
});

