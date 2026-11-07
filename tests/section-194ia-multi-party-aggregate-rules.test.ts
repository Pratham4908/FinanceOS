import { evaluateMultiPartySection194ia } from '../lib/section194iaMultiPartyAggregateRules';

describe('Feature 277: Section 194-IA Multi-Party Aggregate Threshold Rules', () => {
  it('triggers 1% TDS on ₹80L property with 2 buyers (₹40L each) under Budget 2024 amendment', () => {
    const res = evaluateMultiPartySection194ia({
      totalPropertyAgreedConsideration: 8000000,
      totalStampDutyValue: 8000000,
      buyers: [
        { id: 'b1', name: 'Husband', pan: 'ABCDE1234F', sharePercentage: 50 },
        { id: 'b2', name: 'Wife', pan: 'BCDEF2345G', sharePercentage: 50 },
      ],
      sellers: [
        { id: 's1', name: 'Seller 1', pan: 'CDEFG3456H', sharePercentage: 100 },
      ],
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.totalForm26qbFilingsRequired).toBe(2); // 2 buyers * 1 seller
    expect(res.totalTdsAcrossAllParties).toBe(80000); // 1% of 80L
    expect(res.allocations[0].tdsAmountToDeduct).toBe(40000);
    expect(res.allocations[1].tdsAmountToDeduct).toBe(40000);
  });

  it('generates 4 Form 26QB filings for 2 buyers and 2 sellers', () => {
    const res = evaluateMultiPartySection194ia({
      totalPropertyAgreedConsideration: 10000000,
      totalStampDutyValue: 10000000,
      buyers: [
        { id: 'b1', name: 'Buyer A', pan: 'AAAAA1111A', sharePercentage: 50 },
        { id: 'b2', name: 'Buyer B', pan: 'BBBBB2222B', sharePercentage: 50 },
      ],
      sellers: [
        { id: 's1', name: 'Seller X', pan: 'XXXXX8888X', sharePercentage: 60 },
        { id: 's2', name: 'Seller Y', pan: 'YYYYY9999Y', sharePercentage: 40 },
      ],
    });

    expect(res.totalForm26qbFilingsRequired).toBe(4);
    expect(res.totalTdsAcrossAllParties).toBe(100000);
  });
});

