/**
 * Feature 244: Post Office Public Provident Fund (PPF) 15-Year Maturity Extension with / without Contribution
 * Reference: Public Provident Fund Scheme 2019, Rule 11 & Rule 12, Form 4.
 */

export interface PpfExtensionInput {
  balanceAtMaturity: number; // e.g. ₹40,00,000
  extensionMode: "EXTENSION_WITH_CONTRIBUTION" | "EXTENSION_WITHOUT_CONTRIBUTION";
  monthsSinceMaturity: number; // For "with contribution", Form 4 must be filed within 12 months!
  annualContributionPlanned?: number; // Up to ₹1.5L
  currentBlockYearsCompleted: number; // 1 to 5 years
  ppfInterestRatePercent?: number; // 7.1% p.a.
}

export interface PpfExtensionResult {
  isExtensionValid: boolean;
  statutoryFormRequired: string; // Form 4 within 1 year
  isOneYearFormWindowSatisfied: boolean;
  maximumPermissibleAnnualDeposit: number; // ₹1,50,000
  withdrawalRuleDescription: string;
  maxWithdrawalAllowedInBlock: number; // 60% of starting balance if with contribution; 100% if without
  projectedBalanceAfterFiveYears: number;
  statutoryAdvisory: string;
}

const PPF_MAX_ANNUAL_DEPOSIT = 150000;

export function evaluatePpfMaturityExtension(input: PpfExtensionInput): PpfExtensionResult {
  const {
    balanceAtMaturity,
    extensionMode,
    monthsSinceMaturity,
    annualContributionPlanned = 0,
    ppfInterestRatePercent = 7.1,
  } = input;

  const isWithContrib = extensionMode === "EXTENSION_WITH_CONTRIBUTION";
  const isFormWindowValid = !isWithContrib || monthsSinceMaturity <= 12;

  if (isWithContrib && !isFormWindowValid) {
    return {
      isExtensionValid: false,
      statutoryFormRequired: "Form 4 (Notice of extension with contribution)",
      isOneYearFormWindowSatisfied: false,
      maximumPermissibleAnnualDeposit: 0,
      withdrawalRuleDescription: "Deemed extension without contribution under Rule 11.",
      maxWithdrawalAllowedInBlock: balanceAtMaturity,
      projectedBalanceAfterFiveYears: Math.round(
        balanceAtMaturity * Math.pow(1 + ppfInterestRatePercent / 100, 5)
      ),
      statutoryAdvisory: `Form 4 Deadline Expired: Extension with contribution requires Form 4 within 12 months of maturity. Since ${monthsSinceMaturity} months have elapsed, any subsequent deposits are treated as irregular and earn 0% interest and 0% Section 80C. Account converted to extension without contribution.`,
    };
  }

  // 60% partial withdrawal ceiling under Rule 12(2) for extension with contribution
  const maxWithdrawal = isWithContrib
    ? Math.round(balanceAtMaturity * 0.6)
    : balanceAtMaturity;

  // 5-year compounding simulation
  let projected = balanceAtMaturity;
  const deposit = isWithContrib
    ? Math.min(annualContributionPlanned, PPF_MAX_ANNUAL_DEPOSIT)
    : 0;

  for (let yr = 1; yr <= 5; yr++) {
    projected = (projected + deposit) * (1 + ppfInterestRatePercent / 100);
  }

  return {
    isExtensionValid: true,
    statutoryFormRequired: isWithContrib
      ? "Form 4 submitted within 1 year of maturity"
      : "Automatic default (No form required)",
    isOneYearFormWindowSatisfied: true,
    maximumPermissibleAnnualDeposit: isWithContrib ? PPF_MAX_ANNUAL_DEPOSIT : 0,
    withdrawalRuleDescription: isWithContrib
      ? "Capped at 60% of starting balance taken once a year during the 5-year block (Rule 12(2))."
      : "One withdrawal of any amount permitted in each financial year up to 100% of balance (Rule 11(2)).",
    maxWithdrawalAllowedInBlock: maxWithdrawal,
    projectedBalanceAfterFiveYears: Math.round(projected),
    statutoryAdvisory: isWithContrib
      ? `Extension WITH Contribution Active: Form 4 filed within 1 year. Eligible for Section 80C up to ₹1.5L/yr. Sovereign 7.1% tax-free interest compounds balance to ₹${Math.round(projected).toLocaleString()} at Year 5. Partial withdrawal ceiling is ₹${maxWithdrawal.toLocaleString()} (60% of block start).`
      : `Extension WITHOUT Contribution Active: Balance continues to earn 7.1% sovereign tax-free interest. One withdrawal per FY permitted up to full balance without any limit.`,
  };
}

