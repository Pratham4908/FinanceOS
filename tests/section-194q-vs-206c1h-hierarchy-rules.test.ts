import {
  resolve194QVs206C1HHierarchy,
  SEC_10_CRORE_TURNOVER_THRESHOLD,
  SEC_50_LAKH_PURCHASE_THRESHOLD,
} from "../lib/section194qVs206c1hHierarchyRules";

describe("Feature 305: Section 194Q vs 206C(1H) Buyer TDS vs Seller TCS Hierarchy", () => {
  it("should give absolute precedence to Section 194Q when both parties exceed ₹10 Cr turnover", () => {
    const res = resolve194QVs206C1HHierarchy({
      buyerTurnoverPrecedingFy: 150000000, // ₹15 Cr (> 10 Cr)
      sellerTurnoverPrecedingFy: 120000000, // ₹12 Cr (> 10 Cr)
      transactionValue: 8000000, // ₹80 Lakhs
      cumulativeFyPurchases: 0,
      hasValidSellerPan: true,
      hasValidBuyerPan: true,
    });

    expect(res.governingSection).toBe("SECTION_194Q_TDS");
    expect(res.partyResponsibleForWithholding).toBe("BUYER_DEDUCTS_TDS");
    expect(res.taxableBaseAmountAbove50L).toBe(3000000); // 80L - 50L
    expect(res.effectiveRatePercent).toBe(0.1);
    expect(res.withholdingAmount).toBe(3000); // 0.1% of 30,00,000
    expect(res.precedenceExplanation).toContain("absolute precedence to Section 194Q");
  });

  it("should apply Section 206C(1H) TCS when Buyer turnover <= 10 Cr and Seller turnover > 10 Cr", () => {
    const res = resolve194QVs206C1HHierarchy({
      buyerTurnoverPrecedingFy: 50000000, // ₹5 Cr (<= 10 Cr)
      sellerTurnoverPrecedingFy: 150000000, // ₹15 Cr (> 10 Cr)
      transactionValue: 7000000, // ₹70 Lakhs
      cumulativeFyPurchases: 0,
      hasValidSellerPan: true,
      hasValidBuyerPan: true,
    });

    expect(res.governingSection).toBe("SECTION_206C_1H_TCS");
    expect(res.partyResponsibleForWithholding).toBe("SELLER_COLLECTS_TCS");
    expect(res.taxableBaseAmountAbove50L).toBe(2000000); // 70L - 50L
    expect(res.withholdingAmount).toBe(2000); // 0.1% of 20,00,000
  });

  it("should enforce 5% penal TDS under Section 206AA if Seller PAN is missing under 194Q", () => {
    const res = resolve194QVs206C1HHierarchy({
      buyerTurnoverPrecedingFy: 200000000, // ₹20 Cr
      sellerTurnoverPrecedingFy: 50000000,
      transactionValue: 6000000, // ₹60 Lakhs
      cumulativeFyPurchases: 0,
      hasValidSellerPan: false, // Missing PAN
      hasValidBuyerPan: true,
    });

    expect(res.governingSection).toBe("SECTION_194Q_TDS");
    expect(res.effectiveRatePercent).toBe(5.0); // 5% penal rate
    expect(res.withholdingAmount).toBe(50000); // 5% of 10,00,000
  });

  it("should exempt transaction when total value is <= ₹50 Lakhs", () => {
    const res = resolve194QVs206C1HHierarchy({
      buyerTurnoverPrecedingFy: 200000000,
      sellerTurnoverPrecedingFy: 200000000,
      transactionValue: 4000000, // ₹40 Lakhs (<= 50L)
      cumulativeFyPurchases: 0,
      hasValidSellerPan: true,
      hasValidBuyerPan: true,
    });

    expect(res.governingSection).toBe("NEITHER_APPLIES");
    expect(res.withholdingAmount).toBe(0);
  });
});

