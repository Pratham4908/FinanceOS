import {
  evaluatePordAccountStatus,
  PORD_CURRENT_INTEREST_RATE,
  PORD_DEFAULT_FEE_PER_100,
  PORD_MAX_CONSECUTIVE_DEFAULTS,
} from "../lib/pordDefaultFeeAndExtensionRules";

describe("Feature 304: Post Office 5-Year RD Default Fee, Revival & Loan Rules", () => {
  it("should calculate ₹1 per ₹100 default fee for 2 months of missed deposits", () => {
    const res = evaluatePordAccountStatus({
      monthlyDenomination: 5000,
      monthsDepositedSoFar: 18,
      consecutiveDefaultMonths: 2,
      isRevivalWithinTwoMonths: true,
      requestingLoan: false,
    });

    // 5000 / 100 * 1 = ₹50/mo * 2 months = ₹100 fee
    expect(res.totalDefaultFeeDue).toBe(100);
    expect(res.totalAmountToPayForRevival).toBe(10000 + 100); // 10k arrears + 100 fee
    expect(res.isAccountDiscontinued).toBe(false);
    expect(res.maximumLoanAllowed).toBe(Math.round(5000 * 18 * 0.5)); // 45,000
    expect(res.loanInterestRatePercent).toBe(8.7); // 6.7 + 2.0
  });

  it("should flag account as discontinued when consecutive defaults reach 4", () => {
    const res = evaluatePordAccountStatus({
      monthlyDenomination: 2000,
      monthsDepositedSoFar: 10,
      consecutiveDefaultMonths: 4,
      isRevivalWithinTwoMonths: true, // within 2-month grace
      requestingLoan: false,
    });

    expect(res.isAccountDiscontinued).toBe(true);
    expect(res.canReviveAccount).toBe(true);
    expect(res.totalDefaultFeeDue).toBe(80); // (2000/100) * 1 * 4 = 80
  });

  it("should permanently lock account if not revived within 2 months of 4th default", () => {
    const res = evaluatePordAccountStatus({
      monthlyDenomination: 2000,
      monthsDepositedSoFar: 10,
      consecutiveDefaultMonths: 5,
      isRevivalWithinTwoMonths: false, // Expired grace
      requestingLoan: false,
    });

    expect(res.isAccountDiscontinued).toBe(true);
    expect(res.canReviveAccount).toBe(false);
    expect(res.isAccountActive).toBe(false);
    expect(res.ruleExplanation.some((r) => r.includes("permanently discontinued"))).toBe(true);
  });
});

