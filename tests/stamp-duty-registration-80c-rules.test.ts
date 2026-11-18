import {
  calculateStampDutySection80c,
  SECTION_80CCE_CAP,
} from "../lib/stampDutyRegistration80cRules";

describe("Feature 356: Section 80C Stamp Duty & Registration Charges Home Acquisition Deduction", () => {
  it("approves stamp duty deduction up to available 80C headroom for residential home", () => {
    const res = calculateStampDutySection80c({
      isResidentialHouseProperty: true,
      stampDutyAmountPaid: 450000,
      registrationFeesPaid: 50000,
      otherTransferTaxesPaid: 0,
      existingOther80cInvestments: 50000, // ₹1 Lakh headroom left
      ownershipSharePercentage: 100,
      yearsElapsedSincePossession: 1,
      isPropertySoldOrTransferredWithin5Years: false,
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligibleForDeduction).toBe(true);
    expect(res.totalAcquisitionChargesPaid).toBe(500000);
    expect(res.available80cHeadroom).toBe(100000);
    expect(res.approvedSection80cDeduction).toBe(100000); // Capped by ₹1.5L headroom
    expect(res.immediateTaxSaved).toBe(30000);
    expect(res.isClawbackTriggered).toBe(false);
  });

  it("triggers Section 80C(5) clawback if home is transferred within 5 years", () => {
    const res = calculateStampDutySection80c({
      isResidentialHouseProperty: true,
      stampDutyAmountPaid: 200000,
      registrationFeesPaid: 30000,
      otherTransferTaxesPaid: 0,
      existingOther80cInvestments: 0,
      ownershipSharePercentage: 100,
      yearsElapsedSincePossession: 2, // < 5 years
      isPropertySoldOrTransferredWithin5Years: true, // Breach!
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligibleForDeduction).toBe(true);
    expect(res.isClawbackTriggered).toBe(true);
    expect(res.deemedIncomeInYearOfBreach).toBe(150000);
  });

  it("disqualifies commercial properties", () => {
    const res = calculateStampDutySection80c({
      isResidentialHouseProperty: false, // Commercial shop
      stampDutyAmountPaid: 300000,
      registrationFeesPaid: 40000,
      otherTransferTaxesPaid: 0,
      existingOther80cInvestments: 0,
      ownershipSharePercentage: 100,
      yearsElapsedSincePossession: 0,
      isPropertySoldOrTransferredWithin5Years: false,
      marginalTaxBracketPercent: 30,
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.approvedSection80cDeduction).toBe(0);
  });
});
