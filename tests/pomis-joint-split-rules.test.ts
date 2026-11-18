import {
  calculatePomisJointRules,
  POMIS_JOINT_CAP,
  POMIS_SINGLE_CAP,
} from '../lib/pomisJointSplitRules';

describe('Feature 335: Post Office Monthly Income Scheme (POMIS) Joint Split Rules', () => {
  it('calculates equal share split and monthly payout for 2-adult joint account at ₹15 Lakhs ceiling', () => {
    // ₹15,00,000 joint deposit between 2 adults -> ₹7.5L share each
    // 7.4% on 15L = ₹1,11,000 / year -> ₹9,250 / month total (₹4,625 each)
    const res = calculatePomisJointRules({
      category: 'JOINT_2_ADULTS',
      depositAmount: 1500000,
      existingSingleHoldingsHolder1: 100000, // 1L + 7.5L = 8.5L <= 9L
      existingSingleHoldingsHolder2: 0,
      monthsElapsedAtRedemption: 60, // Full maturity
    });

    expect(res.isValidDeposit).toBe(true);
    expect(res.maxAllowableCeiling).toBe(POMIS_JOINT_CAP);
    expect(res.holder1ShareAmount).toBe(750000);
    expect(res.holder2ShareAmount).toBe(750000);
    expect(res.monthlyPayoutTotal).toBe(9250);
    expect(res.monthlyPayoutPerHolder).toBe(4625);
    expect(res.netPrincipalReturnedAtRedemption).toBe(1500000);
    expect(res.prematurePenaltyPercent).toBe(0);
  });

  it('rejects deposit if an individual holder aggregate exceeds ₹9 Lakhs', () => {
    // Joint deposit ₹15L (share ₹7.5L) + existing single holdings ₹2.5L = ₹10L > ₹9L
    const res = calculatePomisJointRules({
      category: 'JOINT_2_ADULTS',
      depositAmount: 1500000,
      existingSingleHoldingsHolder1: 250000,
      monthsElapsedAtRedemption: 60,
    });

    expect(res.isValidDeposit).toBe(false);
    expect(res.rejectionReason).toContain('exceeding the individual ₹9,00,000 ceiling');
  });

  it('grants independent ₹9 Lakh ceiling to minor accounts without eating into guardian quota', () => {
    const res = calculatePomisJointRules({
      category: 'MINOR_ACCOUNT',
      depositAmount: 900000,
      existingSingleHoldingsHolder1: 900000, // Guardian already has 9L
      monthsElapsedAtRedemption: 60,
    });

    expect(res.isValidDeposit).toBe(true);
    expect(res.holder1ShareAmount).toBe(900000);
    expect(res.monthlyPayoutTotal).toBe(5550); // 9L * 7.4% / 12 = 5550
  });

  it('penalizes premature exit between 1 and 3 years with 2% principal deduction', () => {
    const res = calculatePomisJointRules({
      category: 'SINGLE_ADULT',
      depositAmount: 500000,
      existingSingleHoldingsHolder1: 0,
      monthsElapsedAtRedemption: 24, // 2 years
    });

    expect(res.isValidDeposit).toBe(true);
    expect(res.prematurePenaltyPercent).toBe(2);
    expect(res.prematurePenaltyDeduction).toBe(10000); // 2% of 500k
    expect(res.netPrincipalReturnedAtRedemption).toBe(490000);
  });

  it('penalizes premature exit between 3 and 5 years with 1% principal deduction', () => {
    const res = calculatePomisJointRules({
      category: 'SINGLE_ADULT',
      depositAmount: 500000,
      existingSingleHoldingsHolder1: 0,
      monthsElapsedAtRedemption: 42, // 3.5 years
    });

    expect(res.isValidDeposit).toBe(true);
    expect(res.prematurePenaltyPercent).toBe(1);
    expect(res.prematurePenaltyDeduction).toBe(5000); // 1% of 500k
    expect(res.netPrincipalReturnedAtRedemption).toBe(495000);
  });

  it('strictly blocks premature closure before 1 year (12 months)', () => {
    const res = calculatePomisJointRules({
      category: 'SINGLE_ADULT',
      depositAmount: 500000,
      existingSingleHoldingsHolder1: 0,
      monthsElapsedAtRedemption: 8, // 8 months
    });

    expect(res.isValidDeposit).toBe(false);
    expect(res.rejectionReason).toContain('strictly prohibited before 1 year');
  });
});
