/**
 * Feature 255: Public Provident Fund (PPF) 7th Year Loan Facility & Interest Differential Engine
 * Reference: Public Provident Fund Scheme 2019, Rule 10, MOF Notification G.S.R. 915(E).
 */

export interface PpfLoanInput {
  financialYearOfAccountOpening: number; // e.g. 2020 (FY 2020-21)
  currentFinancialYear: number; // e.g. 2024 (FY 2024-25)
  balanceAtEndOfSecondPrecedingFy: number; // Credit standing 2 years prior
  loanAmountRequested: number;
  monthsPlannedForRepayment: number; // Standard is <= 36 months
  isPriorLoanFullyRepaid: boolean; // Second loan cannot be taken until first is repaid
  ppfBaseInterestRatePercent?: number; // 7.1% p.a.
}

export interface PpfLoanResult {
  isEligibleForLoan: boolean;
  statutoryLifecyclePhase: "LOAN_FACILITY_ACTIVE_YR_3_TO_6" | "PARTIAL_WITHDRAWAL_ACTIVE_YR_7_ONWARDS" | "PRE_LOAN_LOCKIN";
  maximumPermissibleLoanAmount: number; // 25% of 2nd preceding FY balance
  acceptedLoanAmount: number;
  applicableConcessionalInterestRatePercent: number; // Base + 1.0% (8.1% p.a.)
  applicablePenalInterestRatePercent: number; // Base + 6.0% (13.1% p.a.) if > 36 months
  isPenalDefaultTriggered: boolean;
  monthlyPrincipalInstallmentEstimate: number;
  totalInterestPayableEstimated: number;
  statutoryGuidance: string;
}

export function evaluatePpfLoanRules(input: PpfLoanInput): PpfLoanResult {
  const {
    financialYearOfAccountOpening,
    currentFinancialYear,
    balanceAtEndOfSecondPrecedingFy,
    loanAmountRequested,
    monthsPlannedForRepayment,
    isPriorLoanFullyRepaid,
    ppfBaseInterestRatePercent = 7.1,
  } = input;

  const yearsElapsed = currentFinancialYear - financialYearOfAccountOpening;

  let phase: "LOAN_FACILITY_ACTIVE_YR_3_TO_6" | "PARTIAL_WITHDRAWAL_ACTIVE_YR_7_ONWARDS" | "PRE_LOAN_LOCKIN" =
    "PRE_LOAN_LOCKIN";

  if (yearsElapsed < 2) {
    phase = "PRE_LOAN_LOCKIN";
  } else if (yearsElapsed >= 2 && yearsElapsed <= 5) {
    phase = "LOAN_FACILITY_ACTIVE_YR_3_TO_6";
  } else {
    phase = "PARTIAL_WITHDRAWAL_ACTIVE_YR_7_ONWARDS";
  }

  // Maximum loan cap: 25% of balance at end of 2nd preceding year
  const maxLoanCap = Math.round(balanceAtEndOfSecondPrecedingFy * 0.25);

  if (phase !== "LOAN_FACILITY_ACTIVE_YR_3_TO_6" || !isPriorLoanFullyRepaid) {
    let reason = "";
    if (phase === "PARTIAL_WITHDRAWAL_ACTIVE_YR_7_ONWARDS") {
      reason = "Account is in or past the 7th financial year: Loan facility terminates. You are now entitled to 100% tax-free partial withdrawals (Rule 10(4)) without any repayment or interest obligation!";
    } else if (phase === "PRE_LOAN_LOCKIN") {
      reason = "Loan facility opens from the 3rd financial year onwards (after completion of 1 year from end of initial FY).";
    } else {
      reason = "Second loan barred: Rule 10(2) dictates no subsequent loan can be granted until the previous loan is fully repaid.";
    }

    return {
      isEligibleForLoan: false,
      statutoryLifecyclePhase: phase,
      maximumPermissibleLoanAmount: phase === "LOAN_FACILITY_ACTIVE_YR_3_TO_6" ? maxLoanCap : 0,
      acceptedLoanAmount: 0,
      applicableConcessionalInterestRatePercent: ppfBaseInterestRatePercent + 1.0,
      applicablePenalInterestRatePercent: ppfBaseInterestRatePercent + 6.0,
      isPenalDefaultTriggered: false,
      monthlyPrincipalInstallmentEstimate: 0,
      totalInterestPayableEstimated: 0,
      statutoryGuidance: reason,
    };
  }

  const accepted = Math.min(loanAmountRequested, maxLoanCap);
  const isDefault = monthsPlannedForRepayment > 36;
  const rate = isDefault
    ? ppfBaseInterestRatePercent + 6.0
    : ppfBaseInterestRatePercent + 1.0;

  const monthlyPrincipal = Math.round(accepted / Math.min(36, monthsPlannedForRepayment));
  const totalInterest = Math.round(accepted * (rate / 100) * (monthsPlannedForRepayment / 12));

  return {
    isEligibleForLoan: true,
    statutoryLifecyclePhase: phase,
    maximumPermissibleLoanAmount: maxLoanCap,
    acceptedLoanAmount: accepted,
    applicableConcessionalInterestRatePercent: ppfBaseInterestRatePercent + 1.0,
    applicablePenalInterestRatePercent: ppfBaseInterestRatePercent + 6.0,
    isPenalDefaultTriggered: isDefault,
    monthlyPrincipalInstallmentEstimate: monthlyPrincipal,
    totalInterestPayableEstimated: totalInterest,
    statutoryGuidance: isDefault
      ? `DEFAULT PENAL INTEREST WARNING: Repayment period of ${monthsPlannedForRepayment} months exceeds statutory 36-month limit! Penal interest rate of 6% above PPF rate (${rate}% p.a.) applies from the date of loan disbursement under Rule 10(3).`
      : `Concessional PPF Loan Approved: ₹${accepted.toLocaleString()} granted at 1.0% differential rate (${rate}% p.a.). Must be repaid in maximum 36 months (₹${monthlyPrincipal.toLocaleString()}/mo).`,
  };
}

