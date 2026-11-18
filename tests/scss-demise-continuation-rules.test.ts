import {
  calculateScssDemiseClaimStatus,
  SCSS_DEFAULT_RATE,
  POSA_DEFAULT_RATE,
} from "../lib/scssDemiseContinuationRules";

describe("Feature 346: SCSS Demise Joint Account Continuation & Premature Closure Rules", () => {
  it("allows eligible spouse age >= 60 to continue account without closure", () => {
    const res = calculateScssDemiseClaimStatus({
      principalDeposit: 3000000,
      claimantCategory: "SPOUSE_JOINT_OR_NOMINEE",
      claimantAge: 63,
      spouseWishesToContinueAccount: true,
      daysHeldBeforeDemise: 365,
      daysBetweenDemiseAndFinalClaim: 30,
    });

    expect(res.canSpouseContinueAccount).toBe(true);
    expect(res.isAccountClosureMandatory).toBe(false);
    expect(res.penaltyDeducted).toBe(0);
    expect(res.statusHeadline).toContain("ACCOUNT CONTINUED BY SPOUSE");
  });

  it("mandates closure for non-spouse nominees with zero premature penalty", () => {
    const res = calculateScssDemiseClaimStatus({
      principalDeposit: 2000000,
      claimantCategory: "NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE",
      claimantAge: 35,
      spouseWishesToContinueAccount: false,
      daysHeldBeforeDemise: 300, // < 2 years, would normally attract 1.5% penalty (₹30k)
      daysBetweenDemiseAndFinalClaim: 60,
    });

    expect(res.canSpouseContinueAccount).toBe(false);
    expect(res.isAccountClosureMandatory).toBe(true);
    expect(res.penaltyDeducted).toBe(0);
    expect(res.penaltySavingsComparedToVoluntaryPrematureExit).toBe(30000); // 1.5% of 20L
    expect(res.principalRefundable).toBe(2000000);
    expect(res.postDemiseInterestAtPosaRate).toBeGreaterThan(0);
  });

  it("allows retired defense/civilian spouse age 55-59 to continue", () => {
    const res = calculateScssDemiseClaimStatus({
      principalDeposit: 1500000,
      claimantCategory: "SPOUSE_JOINT_OR_NOMINEE",
      claimantAge: 56,
      isClaimantRetiredCivilianOrDefense: true,
      spouseWishesToContinueAccount: true,
      daysHeldBeforeDemise: 180,
      daysBetweenDemiseAndFinalClaim: 20,
    });

    expect(res.canSpouseContinueAccount).toBe(true);
    expect(res.isAccountClosureMandatory).toBe(false);
  });
});
