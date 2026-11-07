import { calculateSection54ecBondRules } from '../lib/section54ecCapitalGainBondRules';

describe('Feature 276: Section 54EC Capital Gain Bond Rules', () => {
  it('approves exemption up to ₹50 Lakhs within 6 months on land/building LTCG', () => {
    const res = calculateSection54ecBondRules({
      longTermCapitalGainOnLandOrBuilding: 7500000,
      bondInvestmentAmount: 5000000,
      priorBondInvestmentsInFyOrSubsequentFyForSameAsset: 0,
      monthsElapsedSinceDateOfTransfer: 4,
      isAssetLandOrBuilding: true,
    });

    expect(res.isEligibleUnderSection54ec).toBe(true);
    expect(res.statutoryMaxCapLimit).toBe(5000000);
    expect(res.approvedSection54ecExemption).toBe(5000000);
    expect(res.netTaxableLtcg).toBe(2500000);
    expect(res.bondLockinPeriodYears).toBe(5);
  });

  it('rejects exemption if asset is not land/building or investment is past 6 months', () => {
    const resShares = calculateSection54ecBondRules({
      longTermCapitalGainOnLandOrBuilding: 3000000,
      bondInvestmentAmount: 3000000,
      priorBondInvestmentsInFyOrSubsequentFyForSameAsset: 0,
      monthsElapsedSinceDateOfTransfer: 2,
      isAssetLandOrBuilding: false,
    });
    expect(resShares.isEligibleUnderSection54ec).toBe(false);

    const resLate = calculateSection54ecBondRules({
      longTermCapitalGainOnLandOrBuilding: 3000000,
      bondInvestmentAmount: 3000000,
      priorBondInvestmentsInFyOrSubsequentFyForSameAsset: 0,
      monthsElapsedSinceDateOfTransfer: 8, // Past 6 months
      isAssetLandOrBuilding: true,
    });
    expect(resLate.isEligibleUnderSection54ec).toBe(false);
  });
});

