/**
 * Feature 294: Section 194H Commission / Brokerage TDS & ₹15,000 Exemption Threshold Sentinel
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 194H applies to payments of commission or brokerage to any resident person.
 * - Rate of TDS:
 *   - Historically: 5%
 *   - Finance (No. 2) Act 2024 Amendment: Reduced to 2% with effect from 1st October 2024!
 * - Exemption Threshold under Section 194H First Proviso:
 *   - No deduction if aggregate amount of such income credited/paid or likely to be credited/paid
 *     during the financial year does not exceed ₹15,000.
 * - Scope of Commission / Brokerage:
 *   - Any payment received or receivable, directly or indirectly, by a person acting on behalf of another person
 *     for services in the course of buying or selling of goods, or in relation to any transaction relating to any
 *     asset, valuable article or thing (not being securities).
 * - Exclusions & Carve-outs:
 *   1) Insurance Commission: Covered under Section 194D (not Section 194H).
 *   2) Brokerage on Securities: Specifically excluded by the Explanation to Section 194H.
 *   3) Individual / HUF payers: Liable ONLY if total turnover in preceding FY exceeded ₹1 Crore (for business)
 *      or ₹50 Lakhs (for profession) under Section 44AB.
 * - Non-PAN Penal Rate under Section 206AA: Flat 20%.
 */

export interface Section194hInput {
  paymentAmount: number;
  cumulativeFyCommissionPaid: number;
  isInsuranceCommission: boolean;
  isSecuritiesBrokerage: boolean;
  paymentDateIso: string; // e.g. "2024-11-01" vs "2024-08-01"
  payerIsIndividualOrHuf: boolean;
  payerExceeded44abTurnoverInPrecedingFy: boolean;
  hasValidPan: boolean;
}

export interface Section194hResult {
  isTdsApplicable: boolean;
  applicableTdsRatePercent: number;
  tdsAmount: number;
  netPayableToBroker: number;
  statutoryThreshold: number;
  cumulativeFyTotal: number;
  isExempted: boolean;
  exemptionReason?: string;
  isPenalRateUnder206AA: boolean;
  statutoryProvisions: string[];
}

export const SEC_194H_ANNUAL_THRESHOLD = 15000;
export const SEC_194H_OLD_RATE = 5.0; // 5% prior to 1 Oct 2024
export const SEC_194H_BUDGET_2024_NEW_RATE = 2.0; // 2% w.e.f 1 Oct 2024

export function evaluateSection194hCommissionTds(input: Section194hInput): Section194hResult {
  const {
    paymentAmount,
    cumulativeFyCommissionPaid,
    isInsuranceCommission,
    isSecuritiesBrokerage,
    paymentDateIso,
    payerIsIndividualOrHuf,
    payerExceeded44abTurnoverInPrecedingFy,
    hasValidPan,
  } = input;

  const statutoryProvisions: string[] = [];
  const cumulativeFyTotal = cumulativeFyCommissionPaid + paymentAmount;

  // 1. Carve-out: Insurance commission (governed by 194D)
  if (isInsuranceCommission) {
    return {
      isTdsApplicable: false,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToBroker: paymentAmount,
      statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
      cumulativeFyTotal,
      isExempted: true,
      exemptionReason: "Insurance commission is outside Section 194H and exclusively governed by Section 194D.",
      isPenalRateUnder206AA: false,
      statutoryProvisions: ["Divert to Section 194D withholding."],
    };
  }

  // 2. Carve-out: Securities brokerage
  if (isSecuritiesBrokerage) {
    return {
      isTdsApplicable: false,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToBroker: paymentAmount,
      statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
      cumulativeFyTotal,
      isExempted: true,
      exemptionReason: "Brokerage on transactions in securities is expressly excluded from Section 194H Explanation (i).",
      isPenalRateUnder206AA: false,
      statutoryProvisions: ["Securities stock exchange brokerage is statutory zero-TDS."],
    };
  }

  // 3. Payer liability check for Individual / HUF
  if (payerIsIndividualOrHuf && !payerExceeded44abTurnoverInPrecedingFy) {
    return {
      isTdsApplicable: false,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToBroker: paymentAmount,
      statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
      cumulativeFyTotal,
      isExempted: true,
      exemptionReason:
        "Individual/HUF payer had business turnover <= ₹1 Cr (or profession <= ₹50L) in preceding FY. Exempt from Section 194H obligation.",
      isPenalRateUnder206AA: false,
      statutoryProvisions: ["Second Proviso to Section 194H exempts small individuals/HUFs."],
    };
  }

  // 4. Missing PAN (Section 206AA penal rate)
  if (!hasValidPan) {
    const tdsRate = 20.0;
    const tdsAmount = Math.round((paymentAmount * tdsRate) / 100);
    return {
      isTdsApplicable: true,
      applicableTdsRatePercent: tdsRate,
      tdsAmount,
      netPayableToBroker: paymentAmount - tdsAmount,
      statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
      cumulativeFyTotal,
      isExempted: false,
      isPenalRateUnder206AA: true,
      statutoryProvisions: ["Section 206AA penal 20% TDS enforced due to invalid/missing PAN."],
    };
  }

  // 5. Exemption Threshold check (<= ₹15,000)
  if (cumulativeFyTotal <= SEC_194H_ANNUAL_THRESHOLD) {
    return {
      isTdsApplicable: false,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToBroker: paymentAmount,
      statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
      cumulativeFyTotal,
      isExempted: true,
      exemptionReason: `Cumulative FY commission ₹${cumulativeFyTotal.toLocaleString("en-IN")} is within the statutory ₹15,000 exemption threshold.`,
      isPenalRateUnder206AA: false,
      statutoryProvisions: ["First Proviso to Section 194H: NIL TDS up to ₹15,000 annual aggregate."],
    };
  }

  // 6. Determine standard rate (2% post Oct 1, 2024 vs 5% pre Oct 1, 2024)
  const isPostOct2024 = new Date(paymentDateIso) >= new Date("2024-10-01");
  const applicableRate = isPostOct2024 ? SEC_194H_BUDGET_2024_NEW_RATE : SEC_194H_OLD_RATE;

  if (isPostOct2024) {
    statutoryProvisions.push(
      "Budget 2024 Amendment: Reduced rate of 2% applied (effective 1st October 2024)."
    );
  } else {
    statutoryProvisions.push("Legacy rate of 5% applied (payments prior to 1st October 2024).");
  }

  const tdsAmount = Math.round((paymentAmount * applicableRate) / 100);

  return {
    isTdsApplicable: true,
    applicableTdsRatePercent: applicableRate,
    tdsAmount,
    netPayableToBroker: paymentAmount - tdsAmount,
    statutoryThreshold: SEC_194H_ANNUAL_THRESHOLD,
    cumulativeFyTotal,
    isExempted: false,
    isPenalRateUnder206AA: false,
    statutoryProvisions,
  };
}

