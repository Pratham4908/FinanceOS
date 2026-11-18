/**
 * Feature 348: Section 54EE Capital Gains Exemption for Investment in Notified Start-up Fund Units
 *
 * Statutory References:
 * - Section 54EE of the Income-tax Act, 1961 (inserted by Finance Act, 2016).
 * - Central Government notifications on specified Alternative Investment Funds (AIFs) supporting start-ups.
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee: Any person transferring any long-term capital asset.
 * 2. Qualified Reinvestment: Units of a specified fund notified by the Central Government to finance start-ups.
 * 3. 6-Month Statutory Window: Investment must be executed within 6 months from the date of transfer.
 * 4. ₹50 Lakh Statutory Cap: The investment made in such units by an assessee during the financial year
 *    in which the original asset is transferred and in the subsequent financial year cannot exceed ₹50,00,000.
 * 5. Quantum of Exemption:
 *    - If Cost of Units >= Capital Gain => Whole of Capital Gain exempt (subject to ₹50L cap).
 *    - If Cost of Units < Capital Gain => Cost of Units is exempt.
 * 6. Lock-in Period (3 Years): Units cannot be transferred or converted into money, nor can any loan/advance
 *    be taken on the security of such units within 3 years. Any violation revokes the exemption retroactively
 *    as deemed LTCG in the year of violation.
 */

export interface Section54eeInput {
  isLongTermCapitalAsset: boolean;
  longTermCapitalGain: number;
  reinvestmentInNotifiedFundUnits: number;
  monthsElapsedBeforeInvestment: number; // Must be <= 6 months
  alreadyInvestedInCurrentOrSubsequentFy: number; // Prior investments counting towards ₹50L cap
  isUnitsPledgedOrSoldWithin3Years: boolean;
  ltcgTaxRatePercent?: number; // 12.5% post Budget 2024 or 20%
}

export interface Section54eeResult {
  isEligible: boolean;
  disqualificationReason?: string;
  grossCapitalGain: number;
  eligibleInvestmentConsidered: number;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  taxSaved: number;
  isExemptionRevokedDueToPledgeOrSale: boolean;
  deemedCapitalGainInYearOfRevocation: number;
  notes: string[];
}

export const SECTION_54EE_CAP = 5000000; // ₹50 Lakhs

export function calculateSection54eeExemption(input: Section54eeInput): Section54eeResult {
  const notes: string[] = [];
  const ltcg = Math.max(0, input.longTermCapitalGain);
  const investment = Math.max(0, input.reinvestmentInNotifiedFundUnits);
  const priorInvested = Math.max(0, input.alreadyInvestedInCurrentOrSubsequentFy);
  const taxRate = (input.ltcgTaxRatePercent || 12.5) / 100;

  // Rule 1: Long-term asset requirement
  if (!input.isLongTermCapitalAsset) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 54EE applies exclusively to Long-Term Capital Gains. Short-Term Capital Gains are strictly ineligible.',
      grossCapitalGain: ltcg,
      eligibleInvestmentConsidered: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      taxSaved: 0,
      isExemptionRevokedDueToPledgeOrSale: false,
      deemedCapitalGainInYearOfRevocation: 0,
      notes: ['Ineligible asset tenure.'],
    };
  }

  // Rule 2: 6-month investment timeline
  if (input.monthsElapsedBeforeInvestment > 6) {
    return {
      isEligible: false,
      disqualificationReason: `Investment made after ${input.monthsElapsedBeforeInvestment} months. Section 54EE strictly mandates subscription within 6 months from the date of transfer.`,
      grossCapitalGain: ltcg,
      eligibleInvestmentConsidered: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      taxSaved: 0,
      isExemptionRevokedDueToPledgeOrSale: false,
      deemedCapitalGainInYearOfRevocation: 0,
      notes: ['Failed statutory 6-month deadline.'],
    };
  }

  // Rule 3: ₹50 Lakh cap headroom
  const remainingHeadroom = Math.max(0, SECTION_54EE_CAP - priorInvested);
  const effectiveInvestment = Math.min(investment, remainingHeadroom);

  // Rule 4: Exemption quantum
  const exemptGain = Math.min(effectiveInvestment, ltcg);
  const taxableGain = Math.max(0, ltcg - exemptGain);
  const taxSaved = exemptGain * taxRate;

  // Rule 5: 3-Year Lock-in violation sentinel
  let isRevoked = false;
  let deemedLtcg = 0;
  if (input.isUnitsPledgedOrSoldWithin3Years && exemptGain > 0) {
    isRevoked = true;
    deemedLtcg = exemptGain;
    notes.push(
      'ALERT: Units were pledged or sold within 3 years! Under Section 54EE(2), the exempt capital gain of ₹' +
        exemptGain.toLocaleString('en-IN') +
        ' is deemed to be Long-Term Capital Gain of the previous year in which the pledge or sale occurred.',
    );
  } else {
    notes.push(
      `Eligible Section 54EE exemption: ₹${exemptGain.toLocaleString('en-IN')} (capped by ₹50 Lakh statutory ceiling).`,
    );
    notes.push('Mandatory 3-year lock-in active on notified start-up fund units.');
  }

  return {
    isEligible: true,
    grossCapitalGain: ltcg,
    eligibleInvestmentConsidered: effectiveInvestment,
    exemptCapitalGain: exemptGain,
    taxableCapitalGain: taxableGain,
    taxSaved: Math.round(taxSaved),
    isExemptionRevokedDueToPledgeOrSale: isRevoked,
    deemedCapitalGainInYearOfRevocation: deemedLtcg,
    notes,
  };
}
