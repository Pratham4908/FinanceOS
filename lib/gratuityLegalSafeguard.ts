export interface GratuityDisputeInput {
  lastDrawnMonthlyBasicPlusDa: number;
  completedYearsOfService: number;
  daysDelayedBeyond30Days: number; // employer delayed payout
  disputeReason?: "riotous_conduct" | "willful_damage" | "regular_separation" | "unlawful_employer_withholding";
  estimatedPropertyDamageInr?: number;
}

export interface GratuityDisputeReport {
  statutoryGratuityPayableInr: number;
  delayedPaymentInterestRatePct: number; // 10% statutory simple interest under Sec 7(3A)
  delayedInterestPayableByEmployerInr: number;
  isForfeitureLegallyPermitted: boolean;
  allowableForfeitureAmountInr: number;
  netPayableToEmployeeInr: number;
  legalNoticeAdvice: string;
}

/**
 * Evaluates Payment of Gratuity Act 1972 statutory rules under Sections 4(6) and 7(3A).
 * 1. Section 7(3A): Employer MUST pay 10% simple interest per annum if gratuity is not paid within 30 days!
 * 2. Section 4(6): Forfeiture is ONLY allowed to the extent of damage caused (for property damage),
 *    or for termination involving moral turpitude with criminal conviction. Unlawful withholding is illegal.
 */
export function evaluateGratuityLegalSafeguard(input: GratuityDisputeInput): GratuityDisputeReport {
  const basic = Math.max(0, input.lastDrawnMonthlyBasicPlusDa);
  const years = Math.max(0, input.completedYearsOfService);
  const delayedDays = Math.max(0, input.daysDelayedBeyond30Days);
  const damage = Math.max(0, input.estimatedPropertyDamageInr || 0);

  // Statutory formula: (15 * Last Basic * Tenure) / 26
  const rawGratuity = Math.round((15 * basic * years) / 26);
  const statutoryGratuity = Math.min(2000000, rawGratuity); // ₹20 Lakh statutory cap

  let canForfeit = false;
  let allowableForfeit = 0;

  if (input.disputeReason === "willful_damage") {
    canForfeit = true;
    allowableForfeit = Math.min(statutoryGratuity, damage);
  } else if (input.disputeReason === "riotous_conduct") {
    canForfeit = true;
    allowableForfeit = statutoryGratuity; // Full forfeiture permitted if convicted
  }

  const netGratuity = Math.max(0, statutoryGratuity - allowableForfeit);

  // 10% p.a. simple interest on unpaid gratuity under Section 7(3A)
  const delayedInterest = delayedDays > 0 ? Math.round((netGratuity * 0.10 * delayedDays) / 365) : 0;

  let advice = "";
  if (delayedDays > 0) {
    advice = `Employer is legally mandated under Section 7(3A) to pay ₹${delayedInterest.toLocaleString("en-IN")} in penal interest at 10% p.a. for ${delayedDays} days delay. File Form N with Controlling Authority if unpaid.`;
  } else if (canForfeit) {
    advice = `Forfeiture is strictly restricted to quantified damage of ₹${allowableForfeit.toLocaleString("en-IN")} under Section 4(6). Employer cannot forfeit excess gratuity.`;
  } else {
    advice = "Gratuity cannot be attached by any court decree or withheld arbitrarily by employer under Section 13.";
  }

  return {
    statutoryGratuityPayableInr: statutoryGratuity,
    delayedPaymentInterestRatePct: 10,
    delayedInterestPayableByEmployerInr: delayedInterest,
    isForfeitureLegallyPermitted: canForfeit,
    allowableForfeitureAmountInr: allowableForfeit,
    netPayableToEmployeeInr: netGratuity + delayedInterest,
    legalNoticeAdvice: advice,
  };
}

