/**
 * Feature 314: Section 194G Commission on Lottery Tickets 5% TDS & ₹15,000 Threshold Sentinel
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 194G of the Income-tax Act, 1961.
 * - Payer Scope: Any person responsible for paying to any person stocking, distributing, purchasing or
 *   selling lottery tickets, any income by way of commission, remuneration or prize on such tickets.
 * - Rate of TDS:
 *   - Historically: 5%
 *   - Budget 2024 Amendment (Finance No. 2 Act, 2024): Reduced to 2% w.e.f. 1st October 2024!
 * - Threshold under Section 194G(1) Proviso:
 *   - No deduction shall be made where the amount of such income or aggregate of such amounts credited or paid
 *     or likely to be credited or paid during the financial year does not exceed ₹15,000.
 * - Essential Distinction:
 *   - Section 194B: Governs lottery *winnings* paid to winning ticket holders (flat 30% TDS).
 *   - Section 194G: Governs *distributor commission, stocking remuneration, and unsold prize bonuses*
 *     paid to lottery agents/vendors (2% or 5% TDS).
 * - Section 206AA Penal Rate: Flat 20% if agent PAN is missing.
 */

export interface Section194gInput {
  agentName: string;
  commissionAmountToCredit: number;
  priorCommissionPaidInFy: number;
  paymentDateIso: string; // e.g. "2024-11-01" vs "2024-06-01"
  isPrizeWinningOfTicketHolder: boolean; // Must be false for 194G
  hasValidAgentPan: boolean;
}

export interface Section194gResult {
  isTdsApplicable: boolean;
  agentName: string;
  commissionAmount: number;
  cumulativeFyCommission: number;
  statutoryThreshold: number;
  applicableTdsRatePercent: number;
  tdsAmount: number;
  netPayableToAgent: number;
  isDivertedToSection194B: boolean;
  isPenalRateUnder206AA: boolean;
  statutoryProvisions: string[];
}

export const SEC_194G_STATUTORY_THRESHOLD = 15000; // ₹15,000
export const SEC_194G_OLD_RATE = 5.0; // 5% prior to 1 Oct 2024
export const SEC_194G_BUDGET_2024_NEW_RATE = 2.0; // 2% post 1 Oct 2024

export function evaluateSection194gLotteryTds(input: Section194gInput): Section194gResult {
  const {
    agentName,
    commissionAmountToCredit,
    priorCommissionPaidInFy,
    paymentDateIso,
    isPrizeWinningOfTicketHolder,
    hasValidAgentPan,
  } = input;

  const statutoryProvisions: string[] = [];
  const cumulativeCommission = priorCommissionPaidInFy + commissionAmountToCredit;

  // Carve-out: Lottery winnings of ticket holder (governed by 194B @ 30%)
  if (isPrizeWinningOfTicketHolder) {
    return {
      isTdsApplicable: false,
      agentName,
      commissionAmount: commissionAmountToCredit,
      cumulativeFyCommission: cumulativeCommission,
      statutoryThreshold: SEC_194G_STATUTORY_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToAgent: commissionAmountToCredit,
      isDivertedToSection194B: true,
      isPenalRateUnder206AA: false,
      statutoryProvisions: [
        "Diverted to Section 194B: Winnings from lottery are taxable under Section 194B at 30% flat TDS, not Section 194G (which applies to agent commission/stocking).",
      ],
    };
  }

  // Check PAN
  if (!hasValidAgentPan) {
    const penalRate = 20.0;
    const tdsAmount = Math.round((commissionAmountToCredit * penalRate) / 100);
    return {
      isTdsApplicable: true,
      agentName,
      commissionAmount: commissionAmountToCredit,
      cumulativeFyCommission: cumulativeCommission,
      statutoryThreshold: SEC_194G_STATUTORY_THRESHOLD,
      applicableTdsRatePercent: penalRate,
      tdsAmount,
      netPayableToAgent: commissionAmountToCredit - tdsAmount,
      isDivertedToSection194B: false,
      isPenalRateUnder206AA: true,
      statutoryProvisions: [
        "Section 206AA: Valid agent PAN not furnished. Flat penal TDS rate of 20% enforced.",
      ],
    };
  }

  // Check threshold <= ₹15,000
  if (cumulativeCommission <= SEC_194G_STATUTORY_THRESHOLD) {
    return {
      isTdsApplicable: false,
      agentName,
      commissionAmount: commissionAmountToCredit,
      cumulativeFyCommission: cumulativeCommission,
      statutoryThreshold: SEC_194G_STATUTORY_THRESHOLD,
      applicableTdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToAgent: commissionAmountToCredit,
      isDivertedToSection194B: false,
      isPenalRateUnder206AA: false,
      statutoryProvisions: [
        `Proviso to Section 194G(1): Cumulative annual commission of ₹${cumulativeCommission.toLocaleString(
          "en-IN"
        )} does not exceed the statutory threshold of ₹15,000. No TDS deduction required.`,
      ],
    };
  }

  // Determine rate: 2% post Oct 1, 2024 vs 5% pre Oct 1, 2024
  const isPostOct2024 = new Date(paymentDateIso) >= new Date("2024-10-01");
  const rate = isPostOct2024 ? SEC_194G_BUDGET_2024_NEW_RATE : SEC_194G_OLD_RATE;
  const tdsAmount = Math.round((commissionAmountToCredit * rate) / 100);

  if (isPostOct2024) {
    statutoryProvisions.push(
      "Budget 2024 Amendment: Reduced rate of 2% applied (effective 1st October 2024)."
    );
  } else {
    statutoryProvisions.push("Legacy rate of 5% applied (prior to 1st October 2024).");
  }

  statutoryProvisions.push(
    `Withhold ₹${tdsAmount.toLocaleString(
      "en-IN"
    )} under Section 194G from payment to agent ${agentName}.`
  );
  statutoryProvisions.push("Payer must remit via quarterly Form 26Q and issue Form 16A.");

  return {
    isTdsApplicable: true,
    agentName,
    commissionAmount: commissionAmountToCredit,
    cumulativeFyCommission: cumulativeCommission,
    statutoryThreshold: SEC_194G_STATUTORY_THRESHOLD,
    applicableTdsRatePercent: rate,
    tdsAmount,
    netPayableToAgent: commissionAmountToCredit - tdsAmount,
    isDivertedToSection194B: false,
    isPenalRateUnder206AA: false,
    statutoryProvisions,
  };
}

