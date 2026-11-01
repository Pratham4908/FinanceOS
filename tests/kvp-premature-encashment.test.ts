import { evaluateKvpPrematureEncashment } from "../lib/kvpPrematureEncashment";

describe("Kisan Vikas Patra (KVP) Premature Encashment Schedule (Feature 204)", () => {
  it("should block normal premature encashment before 30 months lock-in", () => {
    const res = evaluateKvpPrematureEncashment({
      depositAmount: 100000,
      monthsCompleted: 24,
      isCourtOrderOrHolderDeath: false,
    });
    expect(res.isEncashmentPermitted).toBe(false);
    expect(res.mandatoryLockinMonths).toBe(30);
    expect(res.totalInterestEarned).toBe(0);
  });

  it("should permit encashment before 30 months on death exception with POSA interest", () => {
    const res = evaluateKvpPrematureEncashment({
      depositAmount: 100000,
      monthsCompleted: 12,
      isCourtOrderOrHolderDeath: true,
    });
    expect(res.isEncashmentPermitted).toBe(true);
    expect(res.totalInterestEarned).toBe(4000); // 100,000 * 4% * 1 yr
    expect(res.grossPayableAmount).toBe(104000);
  });

  it("should calculate exact value from statutory slab for encashment at 36 months", () => {
    // 36 months slab: ₹1,211 per ₹1,000
    const res = evaluateKvpPrematureEncashment({
      depositAmount: 200000,
      monthsCompleted: 36,
      isCourtOrderOrHolderDeath: false,
    });
    expect(res.isEncashmentPermitted).toBe(true);
    expect(res.encashmentValuePerThousand).toBe(1211);
    expect(res.grossPayableAmount).toBe(242200); // 200 * 1211
    expect(res.totalInterestEarned).toBe(42200);
    expect(res.tdsApplicable).toBe(false);
  });

  it("should double investment upon 115-month maturity with 0% TDS", () => {
    const res = evaluateKvpPrematureEncashment({
      depositAmount: 500000,
      monthsCompleted: 115,
      isCourtOrderOrHolderDeath: false,
    });
    expect(res.isEncashmentPermitted).toBe(true);
    expect(res.grossPayableAmount).toBe(1000000);
    expect(res.totalInterestEarned).toBe(500000);
    expect(res.tdsApplicable).toBe(false);
  });
});
