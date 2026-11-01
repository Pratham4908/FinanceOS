import { calculatePomisJointLimit, POMIS_JOINT_MAX_LIMIT_INR, POMIS_SINGLE_MAX_LIMIT_INR } from '../lib/pomisJointMaxLimit';

describe('POMIS Joint Maximum Limit Engine', () => {
  it('calculates ₹9,250 monthly payout on maximum ₹15 Lakh joint deposit', () => {
    const report = calculatePomisJointLimit({
      depositAmountInr: 1500000,
      accountType: 'JOINT_ACCOUNT',
      numberOfJointHolders: 2,
      interestRatePct: 7.4,
    });

    expect(report.depositAmountInr).toBe(POMIS_JOINT_MAX_LIMIT_INR);
    expect(report.monthlyPayoutInr).toBe(9250); // (15,00,000 * 0.074) / 12 = 9250
    expect(report.perHolderMonthlyShareInr).toBe(4625);
    expect(report.total5YearPayoutInr).toBe(9250 * 60);
    expect(report.isTdsDeductedByPostOffice).toBe(false);
  });

  it('enforces ₹9 Lakh ceiling for single account and caps excess', () => {
    const report = calculatePomisJointLimit({
      depositAmountInr: 1200000,
      accountType: 'SINGLE_ACCOUNT',
    });

    expect(report.depositAmountInr).toBe(POMIS_SINGLE_MAX_LIMIT_INR);
    expect(report.excessAmountCappedInr).toBe(300000);
    expect(report.isWithinStatutoryLimit).toBe(false);
  });
});
