import {
  calculateSection194iaMultiPartyTds,
  REAL_ESTATE_194IA_THRESHOLD,
} from '../lib/section194iaMultiPartySplitRules';

describe('Feature 343: Section 194-IA Multi-Party Property TDS Split Engine', () => {
  it('enforces Budget 2024 aggregate rule where property is ₹80 Lakhs split between two buyers (₹40L each)', () => {
    // Property value: ₹80 Lakhs (> ₹50L aggregate)
    // Buyer A (50% = 40L) and Buyer B (50% = 40L)
    // Under Budget 2024, BOTH must deduct 1% TDS (₹40,000 each)
    const res = calculateSection194iaMultiPartyTds({
      propertyAgreedConsideration: 8000000,
      propertyStampDutyValue: 7500000,
      isAgriculturalLand: false,
      coBuyers: [
        { buyerName: 'Buyer A', sharePercentage: 50, hasValidPan: true },
        { buyerName: 'Buyer B', sharePercentage: 50, hasValidPan: true },
      ],
      coSellers: [{ sellerName: 'Seller X', sharePercentage: 100, isResident: true, hasValidPan: true }],
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsMandatory).toBe(true);
    expect(res.benchmarkPropertyValue).toBe(8000000);
    expect(res.totalTdsAcrossAllBuyers).toBe(80000); // 1% of 80 Lakhs
    expect(res.buyerWithholdings).toHaveLength(2);
    expect(res.buyerWithholdings[0].tdsDeductible).toBe(40000); // 1% on 40L
    expect(res.buyerWithholdings[1].tdsDeductible).toBe(40000);
    expect(res.isBudget2024AggregateRuleEnforced).toBe(true);
  });

  it('exempts properties where aggregate consideration and SDV are strictly below ₹50 Lakhs', () => {
    const res = calculateSection194iaMultiPartyTds({
      propertyAgreedConsideration: 4500000,
      propertyStampDutyValue: 4800000, // Highest is 48L < 50L
      isAgriculturalLand: false,
      coBuyers: [{ buyerName: 'Buyer Single', sharePercentage: 100, hasValidPan: true }],
      coSellers: [{ sellerName: 'Seller Single', sharePercentage: 100, isResident: true, hasValidPan: true }],
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsMandatory).toBe(false);
    expect(res.totalTdsAcrossAllBuyers).toBe(0);
    expect(res.exemptionGround).toContain('does not exceed the statutory threshold');
  });

  it('exempts agricultural land from Section 194-IA regardless of value', () => {
    const res = calculateSection194iaMultiPartyTds({
      propertyAgreedConsideration: 15000000, // ₹1.5 Crores
      propertyStampDutyValue: 12000000,
      isAgriculturalLand: true,
      coBuyers: [{ buyerName: 'Buyer A', sharePercentage: 100, hasValidPan: true }],
      coSellers: [{ sellerName: 'Farmer X', sharePercentage: 100, isResident: true, hasValidPan: true }],
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsMandatory).toBe(false);
    expect(res.totalTdsAcrossAllBuyers).toBe(0);
    expect(res.exemptionGround).toContain('Agricultural land is explicitly excluded');
  });
});
