import {
  evaluateSection194jTds,
  SEC_194J_STANDARD_THRESHOLD,
} from "../lib/section194jDualRateMatrixRules";

describe("Feature 290: Section 194J Professional & Technical Dual TDS Rate Matrix", () => {
  it("should deduct 2% for Fees for Technical Services (FTS) exceeding ₹30k", () => {
    const res = evaluateSection194jTds({
      category: "TECHNICAL_SERVICES_FTS",
      paymentAmount: 50000,
      priorPaymentsInFyForSameCategory: 0,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(2);
    expect(res.tdsAmount).toBe(1000); // 2% of 50,000
    expect(res.netPayableToPayee).toBe(49000);
  });

  it("should deduct 10% for Professional Services exceeding ₹30k", () => {
    const res = evaluateSection194jTds({
      category: "PROFESSIONAL_SERVICES",
      paymentAmount: 60000,
      priorPaymentsInFyForSameCategory: 0,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(6000); // 10% of 60,000
    expect(res.netPayableToPayee).toBe(54000);
  });

  it("should deduct 2% for Call Centre Operations exceeding ₹30k", () => {
    const res = evaluateSection194jTds({
      category: "CALL_CENTRE_OPERATIONS",
      paymentAmount: 100000,
      priorPaymentsInFyForSameCategory: 0,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(2);
    expect(res.tdsAmount).toBe(2000);
  });

  it("should deduct 10% TDS from first rupee for Director Remuneration with zero threshold", () => {
    const res = evaluateSection194jTds({
      category: "DIRECTOR_REMUNERATION",
      paymentAmount: 20000, // < 30k
      priorPaymentsInFyForSameCategory: 0,
      hasValidPan: true,
    });

    expect(res.statutoryThreshold).toBe(0);
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(2000); // 10% on entire 20,000
  });

  it("should trigger Section 206AA 20% penal TDS when PAN is absent", () => {
    const res = evaluateSection194jTds({
      category: "TECHNICAL_SERVICES_FTS",
      paymentAmount: 50000,
      priorPaymentsInFyForSameCategory: 0,
      hasValidPan: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.isPenalRateUnder206AA).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(10000); // 20% of 50,000
  });
});

