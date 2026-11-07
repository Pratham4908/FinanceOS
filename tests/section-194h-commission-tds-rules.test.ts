import {
  evaluateSection194hCommissionTds,
  SEC_194H_ANNUAL_THRESHOLD,
  SEC_194H_OLD_RATE,
  SEC_194H_BUDGET_2024_NEW_RATE,
} from "../lib/section194hCommissionTdsRules";

describe("Feature 294: Section 194H Commission / Brokerage TDS Rules", () => {
  it("should apply Budget 2024 reduced rate of 2% for payouts on or after Oct 1, 2024", () => {
    const res = evaluateSection194hCommissionTds({
      paymentAmount: 50000,
      cumulativeFyCommissionPaid: 0,
      isInsuranceCommission: false,
      isSecuritiesBrokerage: false,
      paymentDateIso: "2024-10-15",
      payerIsIndividualOrHuf: false,
      payerExceeded44abTurnoverInPrecedingFy: true,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(2.0); // 2%
    expect(res.tdsAmount).toBe(1000); // 2% of 50,000
    expect(res.netPayableToBroker).toBe(49000);
    expect(res.statutoryProvisions.some((p) => p.includes("Budget 2024 Amendment"))).toBe(true);
  });

  it("should apply 5% rate for payouts before Oct 1, 2024", () => {
    const res = evaluateSection194hCommissionTds({
      paymentAmount: 50000,
      cumulativeFyCommissionPaid: 0,
      isInsuranceCommission: false,
      isSecuritiesBrokerage: false,
      paymentDateIso: "2024-08-15",
      payerIsIndividualOrHuf: false,
      payerExceeded44abTurnoverInPrecedingFy: true,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(5.0); // 5%
    expect(res.tdsAmount).toBe(2500); // 5% of 50,000
    expect(res.netPayableToBroker).toBe(47500);
  });

  it("should exempt commission within ₹15,000 annual threshold", () => {
    const res = evaluateSection194hCommissionTds({
      paymentAmount: 12000,
      cumulativeFyCommissionPaid: 0,
      isInsuranceCommission: false,
      isSecuritiesBrokerage: false,
      paymentDateIso: "2024-11-01",
      payerIsIndividualOrHuf: false,
      payerExceeded44abTurnoverInPrecedingFy: true,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isExempted).toBe(true);
    expect(res.tdsAmount).toBe(0);
  });

  it("should carve out securities brokerage as exempt from 194H", () => {
    const res = evaluateSection194hCommissionTds({
      paymentAmount: 100000,
      cumulativeFyCommissionPaid: 0,
      isInsuranceCommission: false,
      isSecuritiesBrokerage: true,
      paymentDateIso: "2024-11-01",
      payerIsIndividualOrHuf: false,
      payerExceeded44abTurnoverInPrecedingFy: true,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.exemptionReason).toContain("securities is expressly excluded");
  });

  it("should exempt small individual payer not subject to Section 44AB audit", () => {
    const res = evaluateSection194hCommissionTds({
      paymentAmount: 30000,
      cumulativeFyCommissionPaid: 0,
      isInsuranceCommission: false,
      isSecuritiesBrokerage: false,
      paymentDateIso: "2024-11-01",
      payerIsIndividualOrHuf: true,
      payerExceeded44abTurnoverInPrecedingFy: false, // small payer
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.exemptionReason).toContain("<= ₹1 Cr");
  });
});

