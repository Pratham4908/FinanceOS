import { calculateSection80ggRentDeduction } from "../lib/section80ggHraExemptionRules";

describe("Feature 363: Section 80GG Rent Paid Deduction Without HRA Rule 11B Calculator", () => {
  it("computes minimum of ₹5,000/mo, 25% ATI, and Rent - 10% ATI for self-employed taxpayer", () => {
    const res = calculateSection80ggRentDeduction({
      isReceivingAnyHraFromEmployer: false,
      isSelfOrSpouseOrChildOwningHomeAtPlaceOfWork: false,
      adjustedTotalIncome: 600000, // 6 Lakhs (10% = 60k; 25% = 1.5L)
      actualMonthlyRentPaid: 15000, // ₹15k/mo = ₹1,80,000/yr (Excess over 10% = 1.2L)
      monthsRentPaidInFy: 12,
      hasFurnishedForm10Ba: true,
      marginalTaxBracketPercent: 20,
    });

    expect(res.isEligible).toBe(true);
    expect(res.statutoryCapAt5000PerMonth).toBe(60000); // Lowest of 60k, 1.5L, 1.2L
    expect(res.approvedSection80ggDeduction).toBe(60000);
    expect(res.bindingFormulaConstraint).toBe("STATUTORY_5000_MONTHLY_CAP");
    expect(res.annualTaxSaved).toBe(12000); // 20% of 60k
  });

  it("disqualifies employee receiving HRA", () => {
    const res = calculateSection80ggRentDeduction({
      isReceivingAnyHraFromEmployer: true,
      isSelfOrSpouseOrChildOwningHomeAtPlaceOfWork: false,
      adjustedTotalIncome: 800000,
      actualMonthlyRentPaid: 20000,
      monthsRentPaidInFy: 12,
      hasFurnishedForm10Ba: true,
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligible).toBe(false);
    expect(res.approvedSection80ggDeduction).toBe(0);
  });
});
