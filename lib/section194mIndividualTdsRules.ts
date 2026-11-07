/**
 * Feature 297: Section 194M TDS on Payments by Individuals/HUFs to Contractors & Professionals (₹50 Lakhs Threshold)
 * 
 * Statutory Income Tax Act Provisions:
 * - Introduced by Finance (No. 2) Act, 2019 w.e.f. 1st September 2019.
 * - Payer Scope: An Individual or Hindu Undivided Family (HUF) who is NOT liable to deduct tax at source
 *   under Section 194C (contractors), Section 194H (commission/brokerage), or Section 194J (fees for professional services).
 *   (e.g., individuals paying for wedding events, personal house construction, interior decoration, or individuals whose business/profession turnover is below Section 44AB tax audit limits).
 * - Threshold under Section 194M(1):
 *   - TDS is applicable ONLY IF aggregate payments or credits to a resident payee during a financial year
 *     EXCEED ₹50,00,000 (₹50 Lakhs).
 * - Rate of TDS:
 *   - 5% (Budget 2024 lowered some sections, but Section 194M remains 5% for personal high-value contract/professional flows).
 * - Key Procedural Conveniences & Rules:
 *   1) No TAN required! Payer does not need a Tax Deduction and Collection Account Number (Section 194M(2)).
 *   2) Payment of TDS is made using PAN-based Form 26QD challan-cum-statement within 30 days from the end of the month of deduction.
 *   3) TDS Certificate in Form 16D must be issued to the payee within 15 days of filing Form 26QD.
 * - Section 206AA Penal Rate: Flat 20% if payee has no valid PAN.
 */

export interface Section194mInput {
  payerIsIndividualOrHuf: boolean;
  isLiableUnder194C_or_194J: boolean; // If true, governed by 194C/194J instead of 194M
  currentPaymentAmount: number;
  priorPaymentsInFyToSamePayee: number;
  hasValidPan: boolean;
}

export interface Section194mResult {
  isApplicableUnderSection194M: boolean;
  tdsRatePercent: number;
  tdsAmountToDeduct: number;
  netPayableToPayee: number;
  cumulativeFyAmount: number;
  isAboveThreshold: boolean;
  statutoryThreshold: number;
  isPenalRateUnder206AA: boolean;
  complianceInstructions: string[];
}

export const SEC_194M_STATUTORY_THRESHOLD = 5000000; // ₹50 Lakhs
export const SEC_194M_STANDARD_RATE = 5.0; // 5%

export function evaluateSection194mTds(input: Section194mInput): Section194mResult {
  const {
    payerIsIndividualOrHuf,
    isLiableUnder194C_or_194J,
    currentPaymentAmount,
    priorPaymentsInFyToSamePayee,
    hasValidPan,
  } = input;

  const complianceInstructions: string[] = [];
  const cumulativeFyAmount = priorPaymentsInFyToSamePayee + currentPaymentAmount;
  const isAboveThreshold = cumulativeFyAmount > SEC_194M_STATUTORY_THRESHOLD;

  // Case 1: Payer not Individual/HUF
  if (!payerIsIndividualOrHuf) {
    complianceInstructions.push(
      "Payer is a Corporate/Firm/LLP entity. Must deduct TDS under regular Section 194C / 194J, not Section 194M."
    );
    return {
      isApplicableUnderSection194M: false,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToPayee: currentPaymentAmount,
      cumulativeFyAmount,
      isAboveThreshold,
      statutoryThreshold: SEC_194M_STATUTORY_THRESHOLD,
      isPenalRateUnder206AA: false,
      complianceInstructions,
    };
  }

  // Case 2: Payer already covered under Section 194C or 194J (subject to 44AB audit)
  if (isLiableUnder194C_or_194J) {
    complianceInstructions.push(
      "Payer has business/profession turnover exceeding Section 44AB limits. Section 194C or 194J applies directly using TAN."
    );
    return {
      isApplicableUnderSection194M: false,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToPayee: currentPaymentAmount,
      cumulativeFyAmount,
      isAboveThreshold,
      statutoryThreshold: SEC_194M_STATUTORY_THRESHOLD,
      isPenalRateUnder206AA: false,
      complianceInstructions,
    };
  }

  // Case 3: Payments within ₹50 Lakhs threshold
  if (!isAboveThreshold) {
    complianceInstructions.push(
      `Cumulative FY payments of ₹${cumulativeFyAmount.toLocaleString("en-IN")} do not exceed the statutory threshold of ₹${SEC_194M_STATUTORY_THRESHOLD.toLocaleString("en-IN")}. No TDS deduction required under Section 194M.`
    );
    return {
      isApplicableUnderSection194M: false,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToPayee: currentPaymentAmount,
      cumulativeFyAmount,
      isAboveThreshold: false,
      statutoryThreshold: SEC_194M_STATUTORY_THRESHOLD,
      isPenalRateUnder206AA: false,
      complianceInstructions,
    };
  }

  // Case 4: Threshold exceeded - Check PAN
  if (!hasValidPan) {
    const penalRate = 20.0;
    const tdsAmount = Math.round((currentPaymentAmount * penalRate) / 100);
    complianceInstructions.push(
      "Section 206AA: Valid PAN not furnished by payee. Flat penal TDS rate of 20% enforced."
    );
    complianceInstructions.push("Remit TDS using PAN-based Form 26QD without requiring TAN.");
    return {
      isApplicableUnderSection194M: true,
      tdsRatePercent: penalRate,
      tdsAmountToDeduct: tdsAmount,
      netPayableToPayee: currentPaymentAmount - tdsAmount,
      cumulativeFyAmount,
      isAboveThreshold: true,
      statutoryThreshold: SEC_194M_STATUTORY_THRESHOLD,
      isPenalRateUnder206AA: true,
      complianceInstructions,
    };
  }

  // Case 5: Standard Section 194M deduction @ 5%
  const tdsRate = SEC_194M_STANDARD_RATE;
  const tdsAmount = Math.round((currentPaymentAmount * tdsRate) / 100);

  complianceInstructions.push(
    `Cumulative FY payments (₹${cumulativeFyAmount.toLocaleString("en-IN")}) breached ₹50 Lakhs threshold.`
  );
  complianceInstructions.push(
    `Deduct 5% TDS (₹${tdsAmount.toLocaleString("en-IN")}) under Section 194M from current payment.`
  );
  complianceInstructions.push(
    "No TAN required. Remit TDS via electronic challan-cum-statement Form 26QD within 30 days from end of the month of deduction."
  );
  complianceInstructions.push("Issue Form 16D TDS Certificate to payee within 15 days of filing Form 26QD.");

  return {
    isApplicableUnderSection194M: true,
    tdsRatePercent: tdsRate,
    tdsAmountToDeduct: tdsAmount,
    netPayableToPayee: currentPaymentAmount - tdsAmount,
    cumulativeFyAmount,
    isAboveThreshold: true,
    statutoryThreshold: SEC_194M_STATUTORY_THRESHOLD,
    isPenalRateUnder206AA: false,
    complianceInstructions,
  };
}

