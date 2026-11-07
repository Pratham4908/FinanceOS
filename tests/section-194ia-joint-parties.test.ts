import { calculateSection194iaJointAllocations } from "../lib/section194iaJointParties";

describe("Section 194-IA Joint Buyers & Sellers Allocation (Feature 215)", () => {
  it("should enforce TDS on co-buyers even when each co-buyer pays under ₹50 Lakhs if total property >= ₹50L", () => {
    // Total property = 80 Lakhs (>= 50L)
    // 2 Buyers (50% each = 40L each, which is < 50L individually, but transaction >= 50L!)
    // 1 Seller (100%)
    // Requires 2 separate Form 26QB challans of 40,000 TDS each (1% of 40L)
    const res = calculateSection194iaJointAllocations({
      totalAgreedPropertyConsideration: 8000000,
      buyers: [
        { buyerName: "Buyer 1 (Husband)", pan: "ABCDE1234F", sharePercentage: 50 },
        { buyerName: "Buyer 2 (Wife)", pan: "ABCDE5678G", sharePercentage: 50 },
      ],
      sellers: [
        { sellerName: "Seller A", pan: "XYZPK9999Z", sharePercentage: 100 },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.totalChallansRequiredCount).toBe(2);
    expect(res.totalAggregateTds).toBe(80000);
    expect(res.challanBreakdown[0].proportionalDealValue).toBe(4000000);
    expect(res.challanBreakdown[0].tdsAmount).toBe(40000);
    expect(res.challanBreakdown[1].proportionalDealValue).toBe(4000000);
    expect(res.challanBreakdown[1].tdsAmount).toBe(40000);
  });

  it("should create 4 separate Form 26QB challans for 2 buyers and 2 sellers", () => {
    // 2 buyers (50/50), 2 sellers (50/50) = 4 combinations
    const res = calculateSection194iaJointAllocations({
      totalAgreedPropertyConsideration: 10000000,
      buyers: [
        { buyerName: "Buyer 1", pan: "ABCDE1234F", sharePercentage: 50 },
        { buyerName: "Buyer 2", pan: "ABCDE5678G", sharePercentage: 50 },
      ],
      sellers: [
        { sellerName: "Seller 1", pan: "XYZPK1111A", sharePercentage: 50 },
        { sellerName: "Seller 2", pan: "XYZPK2222B", sharePercentage: 50 },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.totalChallansRequiredCount).toBe(4);
    // 10,000,000 * 0.25 = 2,500,000 per combination -> 1% = 25,000 each -> Total = 100,000
    expect(res.totalAggregateTds).toBe(100000);
    expect(res.challanBreakdown[0].tdsAmount).toBe(25000);
  });

  it("should not apply Section 194-IA if total deal value is below ₹50 Lakhs", () => {
    const res = calculateSection194iaJointAllocations({
      totalAgreedPropertyConsideration: 4500000,
      buyers: [
        { buyerName: "Buyer 1", pan: "ABCDE1234F", sharePercentage: 100 },
      ],
      sellers: [
        { sellerName: "Seller 1", pan: "XYZPK1111A", sharePercentage: 100 },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(false);
    expect(res.totalAggregateTds).toBe(0);
    expect(res.totalChallansRequiredCount).toBe(0);
  });
});

