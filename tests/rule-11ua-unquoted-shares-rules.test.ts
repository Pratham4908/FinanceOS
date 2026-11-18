import {
  calculateRule11uaAndAntiAbuse,
  SECTION_56_2_X_THRESHOLD,
} from '../lib/rule11uaUnquotedSharesRules';

describe('Feature 342: Section 50CA & Section 56(2)(x) Rule 11UA Valuation Engine', () => {
  it('computes Rule 11UA FMV and triggers Section 50CA & 56(2)(x) when shares transferred below FMV', () => {
    // Assets: Other Assets = 50 Lakhs, Real Estate SDV = 50 Lakhs -> Total = 1 Crore
    // Liabilities: 20 Lakhs -> Net Asset Value = 80 Lakhs
    // Equity capital: 10 Lakhs (100,000 shares of ₹10 each)
    // FMV per share = 80 Lakhs * (10 / 10 Lakhs) = ₹80 per share
    // Agreed price: ₹50 per share for 10,000 shares
    // Total FMV = 800,000, Actual consideration = 500,000
    // Undervaluation = 300,000 (> 50,000 threshold)
    const res = calculateRule11uaAndAntiAbuse({
      bookValueOfOtherAssetsA: 5000000,
      marketValueOfJewelleryB: 0,
      fairValueOfSecuritiesC: 0,
      stampDutyValueOfRealEstateD: 5000000,
      bookValueOfLiabilitiesL: 2000000,
      totalPaidUpEquityCapitalPE: 1000000,
      paidUpValueOfOneSharePV: 10,
      numberOfSharesTransferred: 10000,
      actualAgreedPricePerShare: 50,
      sellerOriginalCostOfAcquisition: 20,
      isLongTermCapitalAsset: true,
    });

    expect(res.netAssetValueCompany).toBe(8000000);
    expect(res.rule11uaFmvPerShare).toBe(80);
    expect(res.totalRule11uaFmv).toBe(800000);
    expect(res.totalActualConsideration).toBe(500000);
    expect(res.isSection50CaTriggeredForSeller).toBe(true);
    expect(res.deemedSaleConsiderationForSeller).toBe(800000);
    expect(res.capitalGainsComputedOnFmv).toBe(600000); // 800k - 200k cost
    expect(res.isSection56_2_x_TriggeredForBuyer).toBe(true);
    expect(res.buyerDeemedIncomeUnderOtherSources).toBe(300000);
  });

  it('confirms compliance when actual sale price exceeds Rule 11UA FMV', () => {
    const res = calculateRule11uaAndAntiAbuse({
      bookValueOfOtherAssetsA: 4000000,
      marketValueOfJewelleryB: 0,
      fairValueOfSecuritiesC: 0,
      stampDutyValueOfRealEstateD: 0,
      bookValueOfLiabilitiesL: 1000000, // NAV = 30 Lakhs
      totalPaidUpEquityCapitalPE: 1000000,
      paidUpValueOfOneSharePV: 10,
      numberOfSharesTransferred: 5000,
      actualAgreedPricePerShare: 35, // FMV is 30, selling at 35
      sellerOriginalCostOfAcquisition: 10,
      isLongTermCapitalAsset: true,
    });

    expect(res.rule11uaFmvPerShare).toBe(30);
    expect(res.isSection50CaTriggeredForSeller).toBe(false);
    expect(res.deemedSaleConsiderationForSeller).toBe(175000); // 5000 * 35
    expect(res.isSection56_2_x_TriggeredForBuyer).toBe(false);
    expect(res.buyerDeemedIncomeUnderOtherSources).toBe(0);
  });

  it('exempts buyer under Section 56(2)(x) if difference does not exceed ₹50,000 threshold', () => {
    // FMV = ₹80/share, Selling at ₹78/share for 1,000 shares
    // Difference = (80 - 78) * 1,000 = ₹2,000 <= ₹50,000
    const res = calculateRule11uaAndAntiAbuse({
      bookValueOfOtherAssetsA: 8000000,
      marketValueOfJewelleryB: 0,
      fairValueOfSecuritiesC: 0,
      stampDutyValueOfRealEstateD: 0,
      bookValueOfLiabilitiesL: 0,
      totalPaidUpEquityCapitalPE: 1000000,
      paidUpValueOfOneSharePV: 10,
      numberOfSharesTransferred: 1000,
      actualAgreedPricePerShare: 78,
      sellerOriginalCostOfAcquisition: 30,
      isLongTermCapitalAsset: true,
    });

    expect(res.rule11uaFmvPerShare).toBe(80);
    expect(res.isSection50CaTriggeredForSeller).toBe(true); // Seller still deemed at 80
    expect(res.isSection56_2_x_TriggeredForBuyer).toBe(false); // Buyer safe under 50k
    expect(res.buyerDeemedIncomeUnderOtherSources).toBe(0);
  });
});
