import { calculateEvSection80eeb, SECTION_80EEB_MAX_LIMIT } from "../lib/evSection80eeb";

describe("Electric Vehicle Loan Section 80EEB Tax Shield", () => {
  it("calculates ₹1.5L deduction and 5-year tax savings for eligible sanction date", () => {
    const report = calculateEvSection80eeb({
      loanSanctionDate: "2022-08-15",
      annualInterestPaidInr: 120000,
      loanTenureYears: 5,
      taxSlabRatePct: 30,
    });

    expect(report.isEligible80eeb).toBe(true);
    expect(report.annualInterestClaimedInr).toBe(120000);
    expect(report.annualTaxSavedInr).toBe(Math.round(120000 * 0.312)); // ₹37,440/yr
    expect(report.totalCareerTaxSavedInr).toBe(report.annualTaxSavedInr * 5); // ₹1,87,200
  });

  it("disallows loans sanctioned outside statutory window", () => {
    const report = calculateEvSection80eeb({
      loanSanctionDate: "2024-05-10",
      annualInterestPaidInr: 90000,
      loanTenureYears: 4,
    });

    expect(report.isEligible80eeb).toBe(false);
    expect(report.annualInterestClaimedInr).toBe(0);
    expect(report.annualTaxSavedInr).toBe(0);
  });
});

