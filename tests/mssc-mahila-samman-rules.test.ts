import { calculateMsscMahilaSammanRules } from '../lib/msscMahilaSammanRules';

describe('Feature 264: Mahila Samman Savings Certificate Rules', () => {
  it('calculates 7.5% quarterly compounding and confirms TDS exemption under Notification 27/2023', () => {
    const res = calculateMsscMahilaSammanRules({
      depositAmount: 200000,
      priorMsscInvestmentsTotal: 0,
      isAccountHolderFemaleOrMinorGirl: true,
      monthsActiveBeforeExit: 24, // 2-year maturity
      investorMarginalTaxRatePercent: 20,
    });

    expect(res.isEligibleToOpen).toBe(true);
    expect(res.effectiveDepositAccepted).toBe(200000);
    expect(res.fixedInterestRatePercent).toBe(7.5);
    expect(res.maturityGrossAmount).toBeGreaterThan(232000);
    expect(res.isTdsExemptUnderNotification27_2023).toBe(true);
    expect(res.partialWithdrawalPermitted).toBe(true);
  });

  it('rejects male applicants and caps deposit strictly at ₹2 Lakhs', () => {
    const resMale = calculateMsscMahilaSammanRules({
      depositAmount: 200000,
      priorMsscInvestmentsTotal: 0,
      isAccountHolderFemaleOrMinorGirl: false,
      monthsActiveBeforeExit: 24,
    });
    expect(resMale.isEligibleToOpen).toBe(false);

    const resOverCap = calculateMsscMahilaSammanRules({
      depositAmount: 250000,
      priorMsscInvestmentsTotal: 100000,
      isAccountHolderFemaleOrMinorGirl: true,
      monthsActiveBeforeExit: 24,
    });
    expect(resOverCap.effectiveDepositAccepted).toBe(100000);
    expect(resOverCap.excessContributionRejected).toBe(150000);
  });
});

