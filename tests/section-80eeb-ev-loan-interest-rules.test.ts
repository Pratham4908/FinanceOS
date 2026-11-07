import {
  evaluateSection80eebDeduction,
  SEC_80EEB_MAX_DEDUCTION,
} from "../lib/section80eebEvLoanInterestRules";

describe("Feature 303: Section 80EEB Electric Vehicle Loan Interest Rules", () => {
  it("should approve full ₹1.5L deduction for qualifying EV loan sanctioned within statutory window", () => {
    const res = evaluateSection80eebDeduction({
      isIndividual: true,
      loanSanctionDateIso: "2021-08-20",
      isElectricVehicle: true,
      isLoanFromFinancialInstitutionOrNbfc: true,
      annualInterestPayable: 180000,
      isClaimedAsBusinessExpense: false,
    });

    expect(res.isEligibleForSection80EEB).toBe(true);
    expect(res.deductionAllowedUnder80EEB).toBe(SEC_80EEB_MAX_DEDUCTION); // ₹1,50,000 cap
    expect(res.unutilizedInterest).toBe(30000);
    expect(res.disqualificationReasons.length).toBe(0);
  });

  it("should deny deduction if loan was sanctioned after 31 March 2023", () => {
    const res = evaluateSection80eebDeduction({
      isIndividual: true,
      loanSanctionDateIso: "2023-05-15", // After March 31, 2023
      isElectricVehicle: true,
      isLoanFromFinancialInstitutionOrNbfc: true,
      annualInterestPayable: 120000,
      isClaimedAsBusinessExpense: false,
    });

    expect(res.isEligibleForSection80EEB).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("between 1st April 2019 and 31st March 2023"))).toBe(
      true
    );
  });

  it("should deny deduction if vehicle is not electric", () => {
    const res = evaluateSection80eebDeduction({
      isIndividual: true,
      loanSanctionDateIso: "2021-02-10",
      isElectricVehicle: false, // ICE / Petrol / Diesel
      isLoanFromFinancialInstitutionOrNbfc: true,
      annualInterestPayable: 90000,
      isClaimedAsBusinessExpense: false,
    });

    expect(res.isEligibleForSection80EEB).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("must be an Electric Vehicle"))).toBe(true);
  });

  it("should deny deduction if claimed as business expense", () => {
    const res = evaluateSection80eebDeduction({
      isIndividual: true,
      loanSanctionDateIso: "2022-01-15",
      isElectricVehicle: true,
      isLoanFromFinancialInstitutionOrNbfc: true,
      annualInterestPayable: 80000,
      isClaimedAsBusinessExpense: true,
    });

    expect(res.isEligibleForSection80EEB).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("Section 80EEB(3)"))).toBe(true);
  });
});

