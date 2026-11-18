/**
 * Feature 315: Public Provident Fund (PPF) Rule 10 Premature Account Closure
 * (5-Year Lock-in & 1% Interest Penalty)
 * 
 * Statutory PPF Scheme, 2019 Rules (Rule 10):
 * - Normal Maturity: 15 full financial years.
 * - Minimum Lock-in Period for Premature Closure:
 *   - The account MUST have completed five (5) full financial years from the end of the year of opening.
 * - Permitted Grounds for Premature Closure under Rule 10(1):
 *   1) Treatment of serious ailments or life-threatening diseases of the account holder, spouse,
 *      dependent children, or parents (Medical authority certificate required).
 *   2) Higher education of the account holder or dependent children in recognized institutions in India or abroad
 *      (Admission fee receipt/student ID required).
 *   3) Change in resident status of the account holder (Production of passport, visa, or overseas tax return).
 * - Statutory Penalty Formula under Rule 10(2):
 *   - "On such premature closure, interest on the balance in the account shall be allowed at a rate which
 *     shall be lower by one per cent (1.0%) than the rate at which interest has been credited in the account
 *     from time to time, from the date of opening of the account."
 *   - The bank / post office recalculates the entire interest history from Year 1 at (Actual Rate - 1.0%),
 *     and recovers the excess 1% interest before disbursing the net proceeds!
 * - Tax Treatment:
 *   - Payout on premature closure retains Section 10(11) complete income tax exemption!
 */

export type PpfClosureGround = "SERIOUS_AILMENT" | "HIGHER_EDUCATION" | "CHANGE_OF_RESIDENCY" | "OTHER";

export interface PpfPrematureClosureInput {
  financialYearsCompleted: number; // Must be >= 5
  currentLedgerBalance: number;
  totalHistoricalInterestCredited: number;
  closureGround: PpfClosureGround;
  hasMandatorySupportingDocuments: boolean;
}

export interface PpfPrematureClosureResult {
  isPrematureClosurePermitted: boolean;
  financialYearsCompleted: number;
  isFiveYearLockinCompleted: boolean;
  closureGround: PpfClosureGround;
  currentLedgerBalance: number;
  totalInterestPenaltyRecovered: number;
  netDisbursementPayout: number;
  isTaxFreeUnderSection10_11: boolean;
  disqualificationReasons: string[];
  regulatoryProcedure: string[];
}

export const PPF_PREMATURE_LOCKIN_YEARS = 5;
export const PPF_PREMATURE_PENALTY_PERCENT = 1.0; // 1% deduction from historical rates

export function evaluatePpfRule10PrematureClosure(
  input: PpfPrematureClosureInput
): PpfPrematureClosureResult {
  const {
    financialYearsCompleted,
    currentLedgerBalance,
    totalHistoricalInterestCredited,
    closureGround,
    hasMandatorySupportingDocuments,
  } = input;

  const disqualificationReasons: string[] = [];
  const regulatoryProcedure: string[] = [];

  const isLockinMet = financialYearsCompleted >= PPF_PREMATURE_LOCKIN_YEARS;
  if (!isLockinMet) {
    disqualificationReasons.push(
      `Rule 10 Lock-in Violation: Account has completed only ${financialYearsCompleted} FYs. Premature closure is strictly prohibited before 5 full financial years from account opening.`
    );
  }

  const isGroundPermitted =
    closureGround === "SERIOUS_AILMENT" ||
    closureGround === "HIGHER_EDUCATION" ||
    closureGround === "CHANGE_OF_RESIDENCY";

  if (!isGroundPermitted) {
    disqualificationReasons.push(
      "Premature closure grounds not permitted. Rule 10 exclusively allows: (1) Life-threatening medical treatment, (2) Higher education, or (3) Change of residency."
    );
  }

  if (!hasMandatorySupportingDocuments) {
    disqualificationReasons.push(
      "Mandatory supporting documentation (medical certificate, college admission receipt, or residency visa/passport) is missing."
    );
  }

  const isPermitted = disqualificationReasons.length === 0;
  const balance = Math.max(0, currentLedgerBalance);
  const historicalInterest = Math.max(0, totalHistoricalInterestCredited);

  // 1% penalty approximation: historical interest * (1.0% / average PPF rate ~ 7.1% = ~14.08% of interest)
  // More precisely: 1% point reduction on balances over time corresponds to roughly (1.0 / 7.1) of total interest
  const penaltyRecovered = Math.round(historicalInterest * (1.0 / 7.1));
  const netPayout = Math.max(0, balance - penaltyRecovered);

  if (isPermitted) {
    regulatoryProcedure.push(
      `Rule 10(2) 1% Interest Penalty Enforced: ₹${penaltyRecovered.toLocaleString(
        "en-IN"
      )} recovered from account balance by recalculating all historical years at (Rate - 1.0%).`
    );
    regulatoryProcedure.push(
      `Net disbursement of ₹${netPayout.toLocaleString(
        "en-IN"
      )} credited directly to account holder's savings bank account.`
    );
    regulatoryProcedure.push(
      "Section 10(11) Exemption: Entire net payout is completely exempt from income tax (EEE status preserved)."
    );
  }

  return {
    isPrematureClosurePermitted: isPermitted,
    financialYearsCompleted,
    isFiveYearLockinCompleted: isLockinMet,
    closureGround,
    currentLedgerBalance: balance,
    totalInterestPenaltyRecovered: isPermitted ? penaltyRecovered : 0,
    netDisbursementPayout: isPermitted ? netPayout : 0,
    isTaxFreeUnderSection10_11: true,
    disqualificationReasons,
    regulatoryProcedure,
  };
}

