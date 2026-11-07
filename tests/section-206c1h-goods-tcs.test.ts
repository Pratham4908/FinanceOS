import { calculateSection206c1hGoodsTcs } from "../lib/section206c1hGoodsTcs";

describe("Section 206C(1H) 0.1% TCS on Sale of Goods (Feature 225)", () => {
  it("should not apply TCS if seller turnover in preceding year is <= ₹10 Crores", () => {
    const res = calculateSection206c1hGoodsTcs({
      sellerPrecedingYearBusinessTurnoverCrores: 8.5,
      buyerReceiptConsiderationInFy: 7500000,
      currentInvoiceReceiptAmount: 2500000,
      buyerHasValidPanOrAadhaar: true,
      isExportOfGoods: false,
      isGoodsSubjectToImportOrOtherTdsUnderAct: false,
    });
    expect(res.isTcsApplicable).toBe(false);
    expect(res.tcsAmountToCollect).toBe(0);
  });

  it("should exempt exports of goods out of India", () => {
    const res = calculateSection206c1hGoodsTcs({
      sellerPrecedingYearBusinessTurnoverCrores: 25.0,
      buyerReceiptConsiderationInFy: 10000000,
      currentInvoiceReceiptAmount: 5000000,
      buyerHasValidPanOrAadhaar: true,
      isExportOfGoods: true,
      isGoodsSubjectToImportOrOtherTdsUnderAct: false,
    });
    expect(res.isTcsApplicable).toBe(false);
  });

  it("should collect 0.1% TCS strictly on the amount exceeding ₹50 Lakhs", () => {
    // Cumulative receipts: 60,00,000. Current invoice: 20,00,000. Prior: 40,00,000.
    // Taxable portion: 60,00,000 - 50,00,000 = 10,00,000.
    // 0.1% on 10,00,000 = 1,000.
    const res = calculateSection206c1hGoodsTcs({
      sellerPrecedingYearBusinessTurnoverCrores: 15.0,
      buyerReceiptConsiderationInFy: 6000000,
      currentInvoiceReceiptAmount: 2000000,
      buyerHasValidPanOrAadhaar: true,
      isExportOfGoods: false,
      isGoodsSubjectToImportOrOtherTdsUnderAct: false,
    });
    expect(res.isTcsApplicable).toBe(true);
    expect(res.excessAmountSubjectToTcs).toBe(1000000);
    expect(res.tcsRatePercent).toBe(0.1);
    expect(res.tcsAmountToCollect).toBe(1000);
    expect(res.totalInvoiceWithTcs).toBe(2001000);
  });

  it("should charge 1.0% penal TCS under Section 206CC if buyer lacks PAN/Aadhaar", () => {
    const res = calculateSection206c1hGoodsTcs({
      sellerPrecedingYearBusinessTurnoverCrores: 20.0,
      buyerReceiptConsiderationInFy: 7000000,
      currentInvoiceReceiptAmount: 2000000,
      buyerHasValidPanOrAadhaar: false, // Missing PAN
      isExportOfGoods: false,
      isGoodsSubjectToImportOrOtherTdsUnderAct: false,
    });
    expect(res.isTcsApplicable).toBe(true);
    expect(res.tcsRatePercent).toBe(1.0);
    expect(res.tcsAmountToCollect).toBe(20000); // 1.0% on 2,000,000
  });
});

