import { evaluateStampDutySection80c } from "../lib/stampDutyRegistration80c";

describe("Section 80C Stamp Duty & Registration Stack and 5-Year Clawback (Feature 223)", () => {
  it("should permit stamp duty deduction in the year possession is obtained up to ₹1.5L cap", () => {
    // Stamp duty = 1,20,000, Registration = 30,000. Total = 1,50,000.
    const res = evaluateStampDutySection80c({
      stampDutyPaidInFy: 120000,
      registrationFeesPaidInFy: 30000,
      homeLoanPrincipalRepaymentInFy: 0,
      otherSection80cInvestments: 0,
      isPropertyUnderConstructionOrPossessionHandedOver: "POSSESSION_OBTAINED",
      isTransferredWithin5YearsOfPossession: false,
    });
    expect(res.isStampDutyDeductibleInThisFy).toBe(true);
    expect(res.totalStampDutyAndRegistrationPaid).toBe(150000);
    expect(res.effectiveDeductionClaimed).toBe(150000);
    expect(res.unutilizedLossOf80cCap).toBe(0);
    expect(res.isClawbackTriggered).toBe(false);
  });

  it("should disallow deduction if property is still under construction", () => {
    const res = evaluateStampDutySection80c({
      stampDutyPaidInFy: 200000,
      registrationFeesPaidInFy: 40000,
      homeLoanPrincipalRepaymentInFy: 0,
      otherSection80cInvestments: 50000,
      isPropertyUnderConstructionOrPossessionHandedOver: "UNDER_CONSTRUCTION",
      isTransferredWithin5YearsOfPossession: false,
    });
    expect(res.isStampDutyDeductibleInThisFy).toBe(false);
    expect(res.effectiveDeductionClaimed).toBe(50000); // Only other investments
  });

  it("should trigger Section 80C(5) clawback if home is sold within 5 years of possession", () => {
    const res = evaluateStampDutySection80c({
      stampDutyPaidInFy: 100000,
      registrationFeesPaidInFy: 30000,
      homeLoanPrincipalRepaymentInFy: 50000,
      otherSection80cInvestments: 0,
      isPropertyUnderConstructionOrPossessionHandedOver: "POSSESSION_OBTAINED",
      isTransferredWithin5YearsOfPossession: true,
    });
    expect(res.isClawbackTriggered).toBe(true);
    expect(res.clawbackTaxableAmountDeemedIncome).toBe(180000); // 130k + 50k
    expect(res.complianceGuidance).toContain("CRITICAL CLAWBACK UNDER SEC 80C(5)");
  });
});

