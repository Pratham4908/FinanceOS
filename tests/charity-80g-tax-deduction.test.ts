import { calculateCharity80gDeductions, MAX_CASH_DONATION_ELIGIBLE_80G } from "../lib/charity80gTaxDeduction";

describe("Section 80G Charitable Donations Tax Exemption Radar", () => {
  it("calculates 100% deduction for PM CARES and 50% deduction for charitable trusts", () => {
    const report = calculateCharity80gDeductions({
      donations: [
        {
          doneeName: "PM CARES Fund",
          donationCategory: "100_pct_no_limit_pm_cares",
          donationAmountInr: 25000,
        },
        {
          doneeName: "Cry Foundation",
          donationCategory: "50_pct_with_10pct_agi_limit_charitable_trust",
          donationAmountInr: 20000,
        },
      ],
      adjustedGrossTotalIncomeInr: 1200000,
      taxSlabRatePct: 30,
    });

    expect(report.totalDonationPaidInr).toBe(45000);
    // 25,000 (100%) + 10,000 (50% of 20,000) = 35,000 deduction
    expect(report.totalEligible80gDeductionInr).toBe(35000);
    expect(report.annualTaxSavedInr).toBe(Math.round(35000 * 0.312));
    expect(report.disallowedCashDonationAmountInr).toBe(0);
  });

  it("disallows cash donations exceeding ₹2,000 under Section 80G(5D)", () => {
    const report = calculateCharity80gDeductions({
      donations: [
        {
          doneeName: "Temple Trust",
          donationCategory: "50_pct_with_10pct_agi_limit_charitable_trust",
          donationAmountInr: 5000,
          isPaidInCash: true, // > ₹2,000 cash!
        },
      ],
      adjustedGrossTotalIncomeInr: 1000000,
    });

    expect(report.disallowedCashDonationAmountInr).toBe(5000);
    expect(report.totalEligible80gDeductionInr).toBe(0);
  });
});

