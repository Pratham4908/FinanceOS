import { evaluateScssJointAccount } from "../lib/scssSpouseJointRules";

describe("SCSS Joint Account with Spouse Only Rule (Feature 196)", () => {
  it("should reject joint account opened with son or daughter", () => {
    const res = evaluateScssJointAccount({
      primaryHolderAge: 64,
      isPrimaryHolderVrs: false,
      jointHolderAge: 32,
      jointHolderRelationship: "SON_DAUGHTER",
      primaryDepositAmount: 2000000,
    });
    expect(res.isJointAccountPermitted).toBe(false);
    expect(res.jointRelationshipValid).toBe(false);
    expect(res.regulatoryNotice).toContain("strictly prohibit joint accounts with anyone other than the legally wedded SPOUSE");
  });

  it("should permit joint account with spouse even if spouse is under 60 years old", () => {
    const res = evaluateScssJointAccount({
      primaryHolderAge: 62,
      isPrimaryHolderVrs: false,
      jointHolderAge: 52, // Spouse under 60
      jointHolderRelationship: "SPOUSE",
      primaryDepositAmount: 3000000,
      isSpouseIndependentlyEligible: false,
    });
    expect(res.isJointAccountPermitted).toBe(true);
    expect(res.jointRelationshipValid).toBe(true);
    expect(res.totalDepositAccepted).toBe(3000000);
    expect(res.maxCombinedHouseholdLimit).toBe(3000000);
    expect(res.interestPayeeDesignation).toBe("PRIMARY_HOLDER_ONLY");
    // Quarterly interest on 30L @ 8.2%: (30,00,000 * 0.082) / 4 = 61,500
    expect(res.quarterlyInterestEstimate).toBe(61500);
  });

  it("should unlock ₹60 Lakhs household limit when spouse is also independently eligible", () => {
    const res = evaluateScssJointAccount({
      primaryHolderAge: 66,
      isPrimaryHolderVrs: false,
      jointHolderAge: 63,
      jointHolderRelationship: "SPOUSE",
      primaryDepositAmount: 3000000,
      spouseSeparateDepositAmount: 3000000,
      isSpouseIndependentlyEligible: true,
    });
    expect(res.isJointAccountPermitted).toBe(true);
    expect(res.maxCombinedHouseholdLimit).toBe(6000000);
    expect(res.totalDepositAccepted).toBe(6000000);
    expect(res.excessDepositBlocked).toBe(0);
    // Quarterly interest on 60L @ 8.2%: 1,23,000
    expect(res.quarterlyInterestEstimate).toBe(123000);
  });

  it("should cap deposit at ₹30 Lakhs per eligible person and block excess", () => {
    const res = evaluateScssJointAccount({
      primaryHolderAge: 65,
      isPrimaryHolderVrs: false,
      jointHolderAge: 58,
      jointHolderRelationship: "SPOUSE",
      primaryDepositAmount: 3500000, // 5 Lakhs excess
      isSpouseIndependentlyEligible: false,
    });
    expect(res.isJointAccountPermitted).toBe(true);
    expect(res.totalDepositAccepted).toBe(3000000);
    expect(res.excessDepositBlocked).toBe(500000);
  });
});
