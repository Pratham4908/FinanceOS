import { evaluateEpf5YearContinuousServiceTds } from "../lib/epf5YearContinuousService";

describe("EPF 5-Year Continuous Service TDS Sentinel (Feature 192)", () => {
  it("should completely exempt withdrawal if service >= 5 continuous years (60 months)", () => {
    const res = evaluateEpf5YearContinuousServiceTds({
      totalServiceMonths: 65,
      epfWithdrawalAmount: 450000,
      reasonForTermination: "NORMAL_RESIGNATION",
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isWithdrawalTaxExempt).toBe(true);
    expect(res.isContinuousServiceExemptionSatisfied).toBe(true);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayoutToEmployee).toBe(450000);
  });

  it("should exempt withdrawal under 5 years if due to ill health or business discontinuance", () => {
    const res = evaluateEpf5YearContinuousServiceTds({
      totalServiceMonths: 30,
      epfWithdrawalAmount: 200000,
      reasonForTermination: "ILL_HEALTH",
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isWithdrawalTaxExempt).toBe(true);
  });

  it("should not deduct TDS if withdrawal under 5 years is below ₹50,000 threshold", () => {
    const res = evaluateEpf5YearContinuousServiceTds({
      totalServiceMonths: 36,
      epfWithdrawalAmount: 42000,
      reasonForTermination: "NORMAL_RESIGNATION",
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isWithdrawalTaxExempt).toBe(false);
    expect(res.tdsAmount).toBe(0);
  });

  it("should deduct 10% TDS under Section 192A for withdrawal >= ₹50,000 with valid PAN", () => {
    const res = evaluateEpf5YearContinuousServiceTds({
      totalServiceMonths: 24,
      epfWithdrawalAmount: 100000,
      reasonForTermination: "NORMAL_RESIGNATION",
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(10);
    expect(res.tdsAmount).toBe(10000);
    expect(res.netPayoutToEmployee).toBe(90000);
  });

  it("should deduct MMR (31.2%) TDS if PAN is missing", () => {
    const res = evaluateEpf5YearContinuousServiceTds({
      totalServiceMonths: 24,
      epfWithdrawalAmount: 100000,
      reasonForTermination: "NORMAL_RESIGNATION",
      hasValidPan: false,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(31.2);
    expect(res.tdsAmount).toBe(31200);
    expect(res.netPayoutToEmployee).toBe(68800);
  });
});
