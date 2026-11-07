import { evaluateScssHouseholdCeiling } from '../lib/scssSpouseJointCeilingMatrix';

describe('Feature 279: SCSS Spouse Joint Ceiling Matrix Rules', () => {
  it('confirms independent ₹30L limits for both spouses enabling ₹60L household capacity', () => {
    const res = evaluateScssHouseholdCeiling({
      spouse1Name: 'Ramesh',
      spouse1Age: 64,
      spouse1PrimaryDeposits: 0,
      spouse2Name: 'Sita',
      spouse2Age: 62,
      spouse2PrimaryDeposits: 0,
      jointAccountDepositWhereSpouse1IsPrimary: 3000000,
      jointAccountDepositWhereSpouse2IsPrimary: 3000000,
      quarterlyCouponRatePercent: 8.2,
    });

    expect(res.spouse1Status.isWithinStatutoryLimit).toBe(true);
    expect(res.spouse2Status.isWithinStatutoryLimit).toBe(true);
    expect(res.householdCombinedEffectiveDeposits).toBe(6000000);
    expect(res.householdMaximumCombinedCeiling).toBe(6000000);
    expect(res.householdAnnualInterestIncome).toBe(492000); // 8.2% of 60L
    expect(res.householdQuarterlyCashFlow).toBe(123000);
  });

  it('detects breach if primary deposits exceed ₹30L on either spouse', () => {
    const res = evaluateScssHouseholdCeiling({
      spouse1Name: 'Anil',
      spouse1Age: 65,
      spouse1PrimaryDeposits: 2000000,
      spouse2Name: 'Sunita',
      spouse2Age: 61,
      spouse2PrimaryDeposits: 1000000,
      jointAccountDepositWhereSpouse1IsPrimary: 1500000, // 20L + 15L = 35L > 30L!
      jointAccountDepositWhereSpouse2IsPrimary: 0,
    });

    expect(res.spouse1Status.isWithinStatutoryLimit).toBe(false);
    expect(res.spouse1Status.excessDepositToRefund).toBe(500000);
    expect(res.spouse1Status.totalAttributedDeposits).toBe(3500000);
  });
});

