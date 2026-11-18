/**
 * Feature 328: Section 54D Industrial Land & Building Compulsory Acquisition Reinvestment Shield
 *
 * Statutory Reference: Section 54D of the Income-tax Act, 1961.
 *
 * Key Statutory Rules:
 * 1. Scope: Capital gains arising from compulsory acquisition under any law of land or building
 *    forming part of an industrial undertaking belonging to the assessee.
 * 2. 2-Year Prior Industrial Usage Test: The land or building must have been used by the assessee
 *    for the purpose of the business of the industrial undertaking for at least 2 years immediately
 *    preceding the date on which the transfer took place.
 * 3. 3-Year Reinvestment Window: Assessee must purchase any other land or building, or construct
 *    any building, for the purpose of shifting or re-establishing the said undertaking or setting
 *    up another industrial undertaking within 3 years after the date of transfer.
 * 4. Exemption Mechanics:
 *    - If Reinvestment >= Capital Gain => 100% of Capital Gain is exempt.
 *    - If Reinvestment < Capital Gain => Exemption is equal to the Reinvestment amount.
 * 5. Short-term vs Long-term: Applies to BOTH Short-Term and Long-Term Capital Gains!
 * 6. Lock-in Period: 3 years from acquisition/construction date.
 */

export interface Section54dInput {
  isCompulsoryAcquisitionByGovernment: boolean;
  monthsOfPriorIndustrialUsage: number; // Must be >= 24 months (2 years)
  totalCapitalGainsFromAcquisition: number; // STCG or LTCG
  reinvestmentInNewIndustrialLandBuilding: number; // Within 3 years
  depositedInCapitalGainsAccountScheme: number; // CGAS 1988 before ITR due date
}

export interface Section54dResult {
  isEligible: boolean;
  disqualificationReason?: string;
  totalCapitalGains: number;
  totalEligibleReinvestment: number;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  is100PercentExempt: boolean;
  notes: string[];
}

export function calculateSection54dExemption(input: Section54dInput): Section54dResult {
  const notes: string[] = [];
  const gains = Math.max(0, input.totalCapitalGainsFromAcquisition);
  const totalEligibleReinvestment =
    Math.max(0, input.reinvestmentInNewIndustrialLandBuilding) +
    Math.max(0, input.depositedInCapitalGainsAccountScheme);

  // Rule 1: Must be compulsory acquisition
  if (!input.isCompulsoryAcquisitionByGovernment) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 54D is exclusively restricted to compulsory acquisition of industrial property under statutory law. Voluntary sales are ineligible.',
      totalCapitalGains: gains,
      totalEligibleReinvestment: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: gains,
      is100PercentExempt: false,
      notes: ['Disqualified: Not a compulsory acquisition.'],
    };
  }

  // Rule 2: Minimum 2 years prior industrial usage
  if (input.monthsOfPriorIndustrialUsage < 24) {
    return {
      isEligible: false,
      disqualificationReason: `The land or building was used for industrial purposes for only ${input.monthsOfPriorIndustrialUsage} months. Section 54D mandates at least 24 months (2 years) prior industrial usage.`,
      totalCapitalGains: gains,
      totalEligibleReinvestment: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: gains,
      is100PercentExempt: false,
      notes: ['Failed 2-year prior industrial usage requirement.'],
    };
  }

  // Rule 3: Exemption computation
  let exemptCapitalGain = 0;
  if (totalEligibleReinvestment >= gains) {
    exemptCapitalGain = gains;
    notes.push('100% Capital Gain exempt: Reinvestment equals or exceeds total capital gain.');
  } else {
    exemptCapitalGain = totalEligibleReinvestment;
    notes.push(
      `Partial exemption: ₹${totalEligibleReinvestment.toLocaleString('en-IN')} reinvested out of ₹${gains.toLocaleString('en-IN')} capital gain.`,
    );
  }

  const taxableCapitalGain = gains - exemptCapitalGain;
  notes.push('Statutory Lock-in: New industrial asset must not be transferred within 3 years.');

  return {
    isEligible: true,
    totalCapitalGains: gains,
    totalEligibleReinvestment,
    exemptCapitalGain,
    taxableCapitalGain,
    is100PercentExempt: taxableCapitalGain === 0,
    notes,
  };
}
