import { calculateSection194qGoodsPurchaseTds } from '../lib/section194qGoodsPurchaseTds';

describe('Feature 234: Section 194Q Goods Purchase 0.1% TDS', () => {
  it('should deduct 0.1% TDS on purchase exceeding ₹50 Lakhs and override 206C(1H)', () => {
    const res = calculateSection194qGoodsPurchaseTds({
      buyerPrecedingYearTurnoverCrores: 25,
      aggregatePurchasesFromSellerInFy: 7000000,
      currentInvoicePurchaseAmount: 3000000,
      sellerHasValidPan: true,
      isPurchaseOfServices: false,
      isImportOfGoodsFromAbroad: false,
    });

    expect(res.isSection194qApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(0.1);
    expect(res.excessPurchaseSubjectToTds).toBe(2000000); // Prior was 40L, crossed 50L by 20L
    expect(res.tdsAmountToDeduct).toBe(2000); // 0.1% of 20,00,000
    expect(res.overridesSection206c1h).toBe(true);
    expect(res.netPayableToSeller).toBe(3000000 - 2000);
  });

  it('should apply 5% penal rate under Section 206AA if seller lacks PAN', () => {
    const res = calculateSection194qGoodsPurchaseTds({
      buyerPrecedingYearTurnoverCrores: 15,
      aggregatePurchasesFromSellerInFy: 6000000,
      currentInvoicePurchaseAmount: 1000000,
      sellerHasValidPan: false,
      isPurchaseOfServices: false,
      isImportOfGoodsFromAbroad: false,
    });

    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.tdsAmountToDeduct).toBe(50000); // 5% of 10,00,000
  });

  it('should reject if buyer preceding turnover <= ₹10 Crores', () => {
    const res = calculateSection194qGoodsPurchaseTds({
      buyerPrecedingYearTurnoverCrores: 8,
      aggregatePurchasesFromSellerInFy: 8000000,
      currentInvoicePurchaseAmount: 2000000,
      sellerHasValidPan: true,
      isPurchaseOfServices: false,
      isImportOfGoodsFromAbroad: false,
    });

    expect(res.isSection194qApplicable).toBe(false);
    expect(res.tdsAmountToDeduct).toBe(0);
  });
});

