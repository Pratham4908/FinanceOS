import { evaluatePpfLoanRules } from '../lib/ppfLoanFacilityRules';

describe('Feature 255: PPF 7th Year Loan Facility & Interest Differential Engine', () => {
  it('should approve loan up to 25% of second preceding year balance at 1% above PPF rate', () => {
    // Opened 2020 (FY 20-21), Current 2024 (FY 24-25) -> 4 years elapsed -> Eligible!
    const res = evaluatePpfLoanRules({
      financialYearOfAccountOpening: 2020,
      currentFinancialYear: 2024,
      balanceAtEndOfSecondPrecedingFy: 600000,
      loanAmountRequested: 150000,
      monthsPlannedForRepayment: 36,
      isPriorLoanFullyRepaid: true,
      ppfBaseInterestRatePercent: 7.1,
    });

    expect(res.isEligibleForLoan).toBe(true);
    expect(res.statutoryLifecyclePhase).toBe('LOAN_FACILITY_ACTIVE_YR_3_TO_6');
    expect(res.maximumPermissibleLoanAmount).toBe(150000); // 25% of 6,00,000 = 1,50,000
    expect(res.acceptedLoanAmount).toBe(150000);
    expect(res.applicableConcessionalInterestRatePercent).toBe(8.1); // 7.1% + 1.0%
    expect(res.isPenalDefaultTriggered).toBe(false);
  });

  it('should trigger 6% above PPF penal rate if repayment period exceeds 36 months', () => {
    const res = evaluatePpfLoanRules({
      financialYearOfAccountOpening: 2021,
      currentFinancialYear: 2024,
      balanceAtEndOfSecondPrecedingFy: 400000,
      loanAmountRequested: 100000,
      monthsPlannedForRepayment: 48, // > 36 months!
      isPriorLoanFullyRepaid: true,
      ppfBaseInterestRatePercent: 7.1,
    });

    expect(res.isEligibleForLoan).toBe(true);
    expect(res.isPenalDefaultTriggered).toBe(true);
    expect(res.applicablePenalInterestRatePercent).toBe(13.1); // 7.1% + 6.0%
  });

  it('should terminate loan and unlock partial withdrawals in 7th financial year onwards', () => {
    // 7 years elapsed -> Partial withdrawal active!
    const res = evaluatePpfLoanRules({
      financialYearOfAccountOpening: 2017,
      currentFinancialYear: 2024,
      balanceAtEndOfSecondPrecedingFy: 1200000,
      loanAmountRequested: 200000,
      monthsPlannedForRepayment: 12,
      isPriorLoanFullyRepaid: true,
    });

    expect(res.isEligibleForLoan).toBe(false);
    expect(res.statutoryLifecyclePhase).toBe('PARTIAL_WITHDRAWAL_ACTIVE_YR_7_ONWARDS');
  });
});

