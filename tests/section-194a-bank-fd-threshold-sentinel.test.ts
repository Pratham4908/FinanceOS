import { evaluateSection194aBankFdTds } from '../lib/section194aBankFdThresholdSentinel';

describe('Feature 270: Section 194A Bank FD Threshold & Form 15G/15H Sentinel', () => {
  it('applies ₹50,000 threshold for senior citizens and ₹40,000 for non-seniors', () => {
    // Senior citizen with ₹45,000 interest -> Below ₹50k, 0% TDS
    const resSeniorSafe = evaluateSection194aBankFdTds({
      annualFdInterestAccruedInBank: 45000,
      isSeniorCitizen: true,
      hasValidPan: true,
      totalAnnualTaxableIncomeFromAllSources: 400000,
      isSubmittedForm15GOr15H: false,
    });
    expect(resSeniorSafe.statutoryThreshold).toBe(50000);
    expect(resSeniorSafe.isTdsApplicable).toBe(false);
    expect(resSeniorSafe.tdsAmountToDeduct).toBe(0);

    // Non-senior with ₹45,000 interest -> Above ₹40k, 10% TDS
    const resNonSeniorTds = evaluateSection194aBankFdTds({
      annualFdInterestAccruedInBank: 45000,
      isSeniorCitizen: false,
      hasValidPan: true,
      totalAnnualTaxableIncomeFromAllSources: 600000,
      isSubmittedForm15GOr15H: false,
    });
    expect(resNonSeniorTds.statutoryThreshold).toBe(40000);
    expect(resNonSeniorTds.isTdsApplicable).toBe(true);
    expect(resNonSeniorTds.tdsAmountToDeduct).toBe(4500);
  });

  it('waives TDS when valid Form 15H is submitted by eligible senior citizen', () => {
    const res15h = evaluateSection194aBankFdTds({
      annualFdInterestAccruedInBank: 80000,
      isSeniorCitizen: true,
      hasValidPan: true,
      totalAnnualTaxableIncomeFromAllSources: 500000,
      isSubmittedForm15GOr15H: true,
    });

    expect(res15h.isEligibleToSubmitForm15H).toBe(true);
    expect(res15h.isTdsApplicable).toBe(false);
    expect(res15h.tdsAmountToDeduct).toBe(0);
    expect(res15h.netInterestPayout).toBe(80000);
  });
});

