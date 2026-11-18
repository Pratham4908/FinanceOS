import {
  calculateSection194hTds,
  SECTION_194H_THRESHOLD,
} from "../lib/section194hBrokerageRules";

describe("Feature 349: Section 194-H Brokerage or Commission TDS & ₹15,000 Threshold Sentinel", () => {
  it("exempts brokerage up to ₹15,000 threshold", () => {
    const res = calculateSection194hTds({
      payerType: "CORPORATE_OR_FIRM",
      payerPrecedingYearTurnover: 50000000,
      isPayerBusinessOrProfession: true,
      cumulativeBrokeragePaidInFy: 14500,
      paymentDateIsOnOrAfterOct1_2024: true,
      payeeHasValidPan: true,
      isInsuranceCommission: false,
      isUnderwritingCommission: false,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsDeductible).toBe(0);
    expect(res.netPayableToBroker).toBe(14500);
  });

  it("applies Budget 2024 2% rate on post-Oct 1, 2024 payments exceeding ₹15k", () => {
    const res = calculateSection194hTds({
      payerType: "CORPORATE_OR_FIRM",
      payerPrecedingYearTurnover: 50000000,
      isPayerBusinessOrProfession: true,
      cumulativeBrokeragePaidInFy: 100000, // 1 Lakh
      paymentDateIsOnOrAfterOct1_2024: true,
      payeeHasValidPan: true,
      isInsuranceCommission: false,
      isUnderwritingCommission: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(2);
    expect(res.tdsDeductible).toBe(2000);
    expect(res.netPayableToBroker).toBe(98000);
    expect(res.isBudget2024RateCutApplied).toBe(true);
  });

  it("applies 5% rate for payments prior to Oct 1, 2024", () => {
    const res = calculateSection194hTds({
      payerType: "CORPORATE_OR_FIRM",
      payerPrecedingYearTurnover: 50000000,
      isPayerBusinessOrProfession: true,
      cumulativeBrokeragePaidInFy: 100000,
      paymentDateIsOnOrAfterOct1_2024: false,
      payeeHasValidPan: true,
      isInsuranceCommission: false,
      isUnderwritingCommission: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(5);
    expect(res.tdsDeductible).toBe(5000);
  });

  it("imposes 20% TDS under Section 206AA if PAN is missing", () => {
    const res = calculateSection194hTds({
      payerType: "CORPORATE_OR_FIRM",
      payerPrecedingYearTurnover: 50000000,
      isPayerBusinessOrProfession: true,
      cumulativeBrokeragePaidInFy: 50000,
      paymentDateIsOnOrAfterOct1_2024: true,
      payeeHasValidPan: false,
      isInsuranceCommission: false,
      isUnderwritingCommission: false,
    });

    expect(res.applicableTdsRatePercent).toBe(20);
    expect(res.tdsDeductible).toBe(10000);
  });
});
