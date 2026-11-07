import {
  evaluateSection194mTds,
  SEC_194M_STATUTORY_THRESHOLD,
  SEC_194M_STANDARD_RATE,
} from "../lib/section194mIndividualTdsRules";

describe("Feature 297: Section 194M Individual Contractor & Professional TDS Rules", () => {
  it("should deduct 5% TDS when cumulative personal payments exceed ₹50 Lakhs", () => {
    const res = evaluateSection194mTds({
      payerIsIndividualOrHuf: true,
      isLiableUnder194C_or_194J: false,
      currentPaymentAmount: 1000000, // ₹10 Lakhs
      priorPaymentsInFyToSamePayee: 4500000, // Total = ₹55 Lakhs > ₹50L
      hasValidPan: true,
    });

    expect(res.isApplicableUnderSection194M).toBe(true);
    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.tdsAmountToDeduct).toBe(50000); // 5% of 10,00,000
    expect(res.netPayableToPayee).toBe(950000);
    expect(res.complianceInstructions.some((i) => i.includes("Form 26QD"))).toBe(true);
  });

  it("should exempt payments within ₹50 Lakhs threshold", () => {
    const res = evaluateSection194mTds({
      payerIsIndividualOrHuf: true,
      isLiableUnder194C_or_194J: false,
      currentPaymentAmount: 500000,
      priorPaymentsInFyToSamePayee: 4000000, // Total = ₹45 Lakhs <= ₹50L
      hasValidPan: true,
    });

    expect(res.isApplicableUnderSection194M).toBe(false);
    expect(res.tdsAmountToDeduct).toBe(0);
    expect(res.netPayableToPayee).toBe(500000);
  });

  it("should enforce 20% penal rate under Section 206AA if PAN is missing", () => {
    const res = evaluateSection194mTds({
      payerIsIndividualOrHuf: true,
      isLiableUnder194C_or_194J: false,
      currentPaymentAmount: 2000000,
      priorPaymentsInFyToSamePayee: 4000000, // Total = ₹60L > ₹50L
      hasValidPan: false, // Missing PAN
    });

    expect(res.isApplicableUnderSection194M).toBe(true);
    expect(res.isPenalRateUnder206AA).toBe(true);
    expect(res.tdsRatePercent).toBe(20.0);
    expect(res.tdsAmountToDeduct).toBe(400000); // 20% of 20,00,000
    expect(res.netPayableToPayee).toBe(1600000);
  });

  it("should divert corporate payers to regular 194C/194J sections", () => {
    const res = evaluateSection194mTds({
      payerIsIndividualOrHuf: false, // Corporate entity
      isLiableUnder194C_or_194J: true,
      currentPaymentAmount: 6000000,
      priorPaymentsInFyToSamePayee: 0,
      hasValidPan: true,
    });

    expect(res.isApplicableUnderSection194M).toBe(false);
    expect(res.complianceInstructions.some((i) => i.includes("Corporate/Firm/LLP entity"))).toBe(true);
  });
});

