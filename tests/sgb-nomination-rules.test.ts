import { evaluateSgbNominationTransmission } from "../lib/sgbNominationRules";

describe("SGB Nomination & Succession Rules (Feature 193)", () => {
  it("should validate clean 2-nominee registration with 50/50 split", () => {
    const res = evaluateSgbNominationTransmission({
      originalInvestorDeceased: false,
      unitsHeldGrams: 50,
      currentGoldPricePerGram: 7600,
      nominees: [
        { name: "Spouse", isMinor: false, percentageShare: 50 },
        { name: "Child", isMinor: true, guardianName: "Spouse", percentageShare: 50 },
      ],
      hasSuccessionCertificateOrProbate: false,
    });
    expect(res.isNomineeRegistrationCompliant).toBe(true);
    expect(res.isTransmissionValid).toBe(true);
    expect(res.totalPercentageAllocated).toBe(100);
    expect(res.nomineePayoutBreakdown.length).toBe(2);
    expect(res.nomineePayoutBreakdown[0].unitsTransmitted).toBe(25);
  });

  it("should reject nomination if sum does not equal 100%", () => {
    const res = evaluateSgbNominationTransmission({
      originalInvestorDeceased: false,
      unitsHeldGrams: 50,
      currentGoldPricePerGram: 7600,
      nominees: [
        { name: "Nominee 1", isMinor: false, percentageShare: 60 },
      ],
      hasSuccessionCertificateOrProbate: false,
    });
    expect(res.isNomineeRegistrationCompliant).toBe(false);
  });

  it("should transmit to nominees upon death without capital gains tax", () => {
    const res = evaluateSgbNominationTransmission({
      originalInvestorDeceased: true,
      unitsHeldGrams: 100,
      currentGoldPricePerGram: 7500,
      nominees: [
        { name: "Primary Nominee", isMinor: false, percentageShare: 100 },
      ],
      hasSuccessionCertificateOrProbate: false,
    });
    expect(res.isTransmissionValid).toBe(true);
    expect(res.transmissionMethod).toBe("NOMINATION_TRANSMISSION");
    expect(res.isTaxTriggeredOnInheritance).toBe(false);
    expect(res.transmittedValue).toBe(750000);
  });

  it("should block transmission if no nominee and no succession certificate", () => {
    const res = evaluateSgbNominationTransmission({
      originalInvestorDeceased: true,
      unitsHeldGrams: 40,
      currentGoldPricePerGram: 7500,
      nominees: [],
      hasSuccessionCertificateOrProbate: false,
    });
    expect(res.isTransmissionValid).toBe(false);
    expect(res.transmissionMethod).toBe("BLOCKED_PENDING_COURT_DOCS");
  });

  it("should allow transmission to legal heir if succession certificate provided", () => {
    const res = evaluateSgbNominationTransmission({
      originalInvestorDeceased: true,
      unitsHeldGrams: 40,
      currentGoldPricePerGram: 7500,
      nominees: [],
      hasSuccessionCertificateOrProbate: true,
    });
    expect(res.isTransmissionValid).toBe(true);
    expect(res.transmissionMethod).toBe("SUCCESSION_LEGAL_HEIR");
    expect(res.transmittedValue).toBe(300000);
  });
});
