import { calculateSection194eeNssTds } from "../lib/section194eeNssTds";

describe("Section 194EE NSS Withdrawal TDS (Feature 191)", () => {
  it("should exempt payouts to legal heir upon death of the depositor", () => {
    const res = calculateSection194eeNssTds({
      withdrawalAmount: 150000,
      isPaidToLegalHeirOnDeath: true,
      hasValidPan: true,
      hasSubmitted15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.taxableStatus).toBe("EXEMPT_LEGAL_HEIR");
    expect(res.netDisbursement).toBe(150000);
  });

  it("should not deduct TDS if withdrawal is below ₹2,500 threshold", () => {
    const res = calculateSection194eeNssTds({
      withdrawalAmount: 2200,
      isPaidToLegalHeirOnDeath: false,
      hasValidPan: true,
      hasSubmitted15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
  });

  it("should exempt from TDS if Form 15G/15H is furnished with PAN", () => {
    const res = calculateSection194eeNssTds({
      withdrawalAmount: 50000,
      isPaidToLegalHeirOnDeath: false,
      hasValidPan: true,
      hasSubmitted15G15H: true,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.taxableStatus).toBe("ZERO_TDS_DECLARATION");
  });

  it("should deduct 20% TDS when withdrawal >= ₹2,500 without Form 15G/15H", () => {
    const res = calculateSection194eeNssTds({
      withdrawalAmount: 80000,
      isPaidToLegalHeirOnDeath: false,
      hasValidPan: true,
      hasSubmitted15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.tdsAmount).toBe(16000);
    expect(res.netDisbursement).toBe(64000);
  });
});
