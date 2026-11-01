export type CashTransactionNature = 'SINGLE_DAY_AGGREGATE' | 'SINGLE_INVOICE_TRANSACTION' | 'SINGLE_OCCASION_EVENT';

export interface Section269stInput {
  cashReceivedAmountInr: number;
  transactionNature?: CashTransactionNature;
  isPayerGovernmentOrBank?: boolean; // Exempt from Sec 269ST
  hasAccountPayeeDigitalReceipt: boolean; // IMPS, NEFT, RTGS, UPI, Cheque
}

export interface Section269stReport {
  cashReceivedInr: number;
  isIllegalUnder269st: boolean;
  statutoryLimitInr: number; // ₹2,00,000
  potentialPenaltySection271DaInr: number; // 100% of cash received!
  riskSeverity: 'ZERO_COMPLIANT' | 'CATASTROPHIC_100_PERCENT_PENALTY';
  statutoryAdvisory: string;
}

export const SECTION_269ST_THRESHOLD_INR = 200000;

/**
 * Validates Section 269ST prohibition on cash receipts of ₹2,00,000 or more
 * and alerts to Section 271DA 100% equal penalty risks.
 */
export function evaluateSection269stCashPenalty(input: Section269stInput): Section269stReport {
  const cash = Math.max(0, input.cashReceivedAmountInr);
  const isDigital = input.hasAccountPayeeDigitalReceipt;
  const isGovtOrBank = Boolean(input.isPayerGovernmentOrBank);

  // If received through digital/account payee banking channels or from bank/govt, it's 100% exempt
  if (isDigital || isGovtOrBank) {
    return {
      cashReceivedInr: cash,
      isIllegalUnder269st: false,
      statutoryLimitInr: SECTION_269ST_THRESHOLD_INR,
      potentialPenaltySection271DaInr: 0,
      riskSeverity: 'ZERO_COMPLIANT',
      statutoryAdvisory: '100% Legally Compliant. Received via electronic clearing / account payee banking channels.',
    };
  }

  // Under Section 269ST, receipt of ₹2,00,000 or more in cash is prohibited
  const isBreached = cash >= SECTION_269ST_THRESHOLD_INR;
  const penalty = isBreached ? cash : 0; // 100% penalty under Section 271DA

  return {
    cashReceivedInr: cash,
    isIllegalUnder269st: isBreached,
    statutoryLimitInr: SECTION_269ST_THRESHOLD_INR,
    potentialPenaltySection271DaInr: penalty,
    riskSeverity: isBreached ? 'CATASTROPHIC_100_PERCENT_PENALTY' : 'ZERO_COMPLIANT',
    statutoryAdvisory: isBreached
      ? `ILLEGAL UNDER SECTION 269ST: Receiving ₹${cash.toLocaleString('en-IN')} in cash triggers Section 271DA penalty of ₹${penalty.toLocaleString('en-IN')} (100% of cash amount)! Insist strictly on UPI, NEFT, RTGS, or Account Payee Cheque.`
      : `Cash receipt of ₹${cash.toLocaleString('en-IN')} is within the statutory ₹2,00,000 threshold. No Section 269ST penalty.`,
  };
}
