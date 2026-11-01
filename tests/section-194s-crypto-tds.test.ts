import { calculateSection194sCryptoTds } from "../lib/section194sCryptoTds";

describe("Section 194S Crypto / VDA 1% TDS (Feature 203)", () => {
  it("should not deduct TDS if specified person transfer is under ₹50,000 threshold", () => {
    const res = calculateSection194sCryptoTds({
      transferConsiderationAmount: 25000,
      isSpecifiedPersonBuyer: true,
      annualAggregateCryptoTransfersInFy: 40000,
      sellerHasPan: true,
      isPeerToPeerDirectTransfer: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.statutoryExemptionThreshold).toBe(50000);
    expect(res.tdsDeductibleAmount).toBe(0);
  });

  it("should deduct 1% TDS on crypto transfers once threshold is crossed", () => {
    const res = calculateSection194sCryptoTds({
      transferConsiderationAmount: 100000,
      isSpecifiedPersonBuyer: true,
      annualAggregateCryptoTransfersInFy: 120000,
      sellerHasPan: true,
      isPeerToPeerDirectTransfer: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(1);
    expect(res.tdsDeductibleAmount).toBe(1000);
    expect(res.netPayoutToSeller).toBe(99000);
    expect(res.lossOffsetAllowed).toBe(false);
  });

  it("should enforce ₹10,000 threshold for non-specified corporate buyers", () => {
    const res = calculateSection194sCryptoTds({
      transferConsiderationAmount: 15000,
      isSpecifiedPersonBuyer: false, // Non-specified person
      annualAggregateCryptoTransfersInFy: 25000,
      sellerHasPan: true,
      isPeerToPeerDirectTransfer: true,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryExemptionThreshold).toBe(10000);
    expect(res.tdsRate).toBe(1);
    expect(res.tdsDeductibleAmount).toBe(150);
    expect(res.deductionResponsibility).toBe("BUYER_DIRECT_P2P");
  });

  it("should charge 20% penal TDS if seller PAN is missing", () => {
    const res = calculateSection194sCryptoTds({
      transferConsiderationAmount: 80000,
      isSpecifiedPersonBuyer: true,
      annualAggregateCryptoTransfersInFy: 80000,
      sellerHasPan: false,
      isPeerToPeerDirectTransfer: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.tdsDeductibleAmount).toBe(16000);
    expect(res.netPayoutToSeller).toBe(64000);
  });
});
