import {
  evaluateSection80eEducationLoan,
  SEC_80E_MAX_CONSECUTIVE_YEARS,
} from "../lib/section80eEducationLoanRules";

describe("Feature 312: Section 80E Education Loan Interest Deduction Rules", () => {
  it("should allow unlimited interest deduction in Year 4 of 8-year window", () => {
    const res = evaluateSection80eEducationLoan({
      isIndividualBorrower: true,
      annualInterestPaidInFy: 340000, // ₹3.4 Lakhs interest
      principalRepaidInFy: 200000,
      consecutiveYearOfClaim: 4,
      isFromApprovedFinancialInstitution: true,
      isForHigherEducation: true,
    });

    expect(res.isEligibleForSection80E).toBe(true);
    expect(res.isWithinEightYearWindow).toBe(true);
    expect(res.deductibleInterestAmount).toBe(340000); // Unlimited full deduction
    expect(res.nonDeductiblePrincipalAmount).toBe(200000);
    expect(res.remainingEligibleYears).toBe(4); // 8 - 4
  });

  it("should disqualify claims in Year 9 (exceeding 8 consecutive years)", () => {
    const res = evaluateSection80eEducationLoan({
      isIndividualBorrower: true,
      annualInterestPaidInFy: 150000,
      principalRepaidInFy: 100000,
      consecutiveYearOfClaim: 9, // > 8 years
      isFromApprovedFinancialInstitution: true,
      isForHigherEducation: true,
    });

    expect(res.isEligibleForSection80E).toBe(false);
    expect(res.isWithinEightYearWindow).toBe(false);
    expect(res.deductibleInterestAmount).toBe(0);
    expect(res.disqualificationReasons.some((r) => r.includes("maximum of 8 consecutive"))).toBe(true);
  });

  it("should disqualify loans not taken from an approved financial institution", () => {
    const res = evaluateSection80eEducationLoan({
      isIndividualBorrower: true,
      annualInterestPaidInFy: 120000,
      principalRepaidInFy: 50000,
      consecutiveYearOfClaim: 2,
      isFromApprovedFinancialInstitution: false, // from friend / relative
      isForHigherEducation: true,
    });

    expect(res.isEligibleForSection80E).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("banking company, financial institution"))).toBe(
      true
    );
  });
});

