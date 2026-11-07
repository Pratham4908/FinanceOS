/**
 * Feature 304: Post Office 5-Year Recurring Deposit (RD) Default Fee, Revival & Extension Rules
 * 
 * Statutory Post Office Savings Bank / National Savings Recurring Deposit Scheme Rules:
 * - Current Interest Rate: 6.7% per annum compounded quarterly.
 * - Monthly deposit timeline:
 *   - Accounts opened on or before 15th of a month: Deposit must be made on or before 15th of every month.
 *   - Accounts opened after 15th: Deposit must be made by the last working day of the month.
 * - Default Fee under Rule 6:
 *   - If deposit is not made within the specified date, a default fee of ₹1.00 for every ₹100 of monthly
 *     denomination is charged for each month of default!
 * - Discontinued Account:
 *   - If defaults are made in 4 consecutive months, the account becomes discontinued.
 *   - Revival window: Permitted within two (2) months from the month of the 4th default upon payment of all
 *     arrear installments plus total default fees.
 *   - If not revived within 2 months, no further deposits are accepted.
 * - Loan Facility:
 *   - Permitted after 12 monthly installments (1 year) are deposited.
 *   - Maximum loan: Up to 50% of the balance standing to the credit of the account.
 *   - Loan interest rate: 2% over and above the RD interest rate (i.e., 6.7% + 2% = 8.7% p.a.).
 * - Extension:
 *   - Can be extended for another 5 years (total 10 years) at the interest rate applicable on maturity date.
 */

export interface PordAccountInput {
  monthlyDenomination: number; // e.g. ₹5,000 / month
  monthsDepositedSoFar: number; // e.g. 24 months
  consecutiveDefaultMonths: number; // 0 to 6
  isRevivalWithinTwoMonths: boolean;
  requestingLoan: boolean;
}

export interface PordAccountResult {
  monthlyDenomination: number;
  currentInterestRatePercent: number;
  totalPrincipalDeposited: number;
  isAccountActive: boolean;
  isAccountDiscontinued: boolean;
  canReviveAccount: boolean;
  totalDefaultFeeDue: number;
  totalAmountToPayForRevival: number;
  maximumLoanAllowed: number;
  loanInterestRatePercent: number;
  ruleExplanation: string[];
}

export const PORD_CURRENT_INTEREST_RATE = 6.7; // 6.7% quarterly compounding
export const PORD_DEFAULT_FEE_PER_100 = 1.0; // ₹1 per ₹100 per month
export const PORD_MAX_CONSECUTIVE_DEFAULTS = 4;
export const PORD_LOAN_INTEREST_SPREAD = 2.0; // +2%

export function evaluatePordAccountStatus(input: PordAccountInput): PordAccountResult {
  const {
    monthlyDenomination,
    monthsDepositedSoFar,
    consecutiveDefaultMonths,
    isRevivalWithinTwoMonths,
    requestingLoan,
  } = input;

  const denom = Math.max(100, monthlyDenomination);
  const defaults = Math.max(0, consecutiveDefaultMonths);
  const totalPrincipalDeposited = denom * monthsDepositedSoFar;

  const isDiscontinued = defaults >= PORD_MAX_CONSECUTIVE_DEFAULTS;
  const canRevive = isDiscontinued && isRevivalWithinTwoMonths;
  const isAccountActive = !isDiscontinued || canRevive;

  // Calculate default fee: (Denomination / 100) * 1.0 * number of defaulted months
  const feePerMonth = (denom / 100) * PORD_DEFAULT_FEE_PER_100;
  const totalDefaultFeeDue = Math.round(feePerMonth * defaults);
  const arrearDepositsDue = denom * defaults;
  const totalAmountToPayForRevival = arrearDepositsDue + totalDefaultFeeDue;

  // Loan computation: up to 50% of balance after 12 months
  let maximumLoan = 0;
  if (monthsDepositedSoFar >= 12 && isAccountActive) {
    // 50% of deposited principal (approximate credit balance)
    maximumLoan = Math.round(totalPrincipalDeposited * 0.5);
  }

  const loanRate = PORD_CURRENT_INTEREST_RATE + PORD_LOAN_INTEREST_SPREAD; // 8.7%

  const ruleExplanation: string[] = [];
  if (defaults === 0) {
    ruleExplanation.push("Account is regular with zero defaults.");
  } else if (defaults < PORD_MAX_CONSECUTIVE_DEFAULTS) {
    ruleExplanation.push(
      `Account has ${defaults} default month(s). Default fee of ₹${totalDefaultFeeDue.toLocaleString(
        "en-IN"
      )} (₹1 per ₹100) must be paid along with arrears.`
    );
  } else if (canRevive) {
    ruleExplanation.push(
      `4 consecutive defaults triggered. Account discontinued but REVIVABLE within 2 months by paying ₹${totalAmountToPayForRevival.toLocaleString(
        "en-IN"
      )} (Arrears ₹${arrearDepositsDue.toLocaleString(
        "en-IN"
      )} + Default Fees ₹${totalDefaultFeeDue.toLocaleString("en-IN")}).`
    );
  } else {
    ruleExplanation.push(
      "Account is permanently discontinued (exceeded 4 consecutive defaults and 2-month revival grace window). No further deposits allowed."
    );
  }

  if (monthsDepositedSoFar >= 12) {
    ruleExplanation.push(
      `Loan facility available: Eligible for up to ₹${maximumLoan.toLocaleString(
        "en-IN"
      )} (50% balance) at ${loanRate.toFixed(1)}% p.a. simple interest.`
    );
  } else {
    ruleExplanation.push(
      `Loan facility locked: Requires at least 12 monthly deposits (currently ${monthsDepositedSoFar} months).`
    );
  }

  return {
    monthlyDenomination: denom,
    currentInterestRatePercent: PORD_CURRENT_INTEREST_RATE,
    totalPrincipalDeposited,
    isAccountActive,
    isAccountDiscontinued: isDiscontinued,
    canReviveAccount: canRevive,
    totalDefaultFeeDue,
    totalAmountToPayForRevival,
    maximumLoanAllowed: maximumLoan,
    loanInterestRatePercent: loanRate,
    ruleExplanation,
  };
}

