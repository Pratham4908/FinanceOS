/**
 * Feature 319: Section 54F Net Consideration Proportional Capital Gains Exemption Engine
 *
 * Statutory Reference: Section 54F of the Income-tax Act, 1961.
 * Amending Statutes: Finance Act, 2023 (₹10 Crore Cap on new residential house investment).
 *
 * Key Statutory Rules:
 * 1. Eligibility: Long-term capital asset OTHER than a residential house property
 *    (e.g. plot of land, commercial building, gold, shares, private equity).
 * 2. Reinvestment Asset: One residential house in India.
 * 3. Proportional Exemption Formula:
 *    - If Cost of New House >= Net Consideration => Exemption = 100% of LTCG.
 *    - If Cost of New House < Net Consideration => Exemption = LTCG * (Eligible Cost of New House / Net Consideration).
 * 4. Finance Act 2023 Cap: Where the cost of the new asset exceeds ₹10 Crores (₹100,000,000),
 *    the amount exceeding ₹10 Crores is ignored for Section 54F calculation.
 * 5. Pre-Existing House Ownership Condition: The taxpayer MUST NOT own more than ONE
 *    residential house (other than the newly acquired house) on the date of transfer of the original asset.
 * 6. Lock-in Period: 3 years from date of acquisition/construction of new residential house.
 */

export interface Section54fInput {
  transferredAssetType: 'VACANT_PLOT' | 'COMMERCIAL_PROPERTY' | 'GOLD_JEWELLERY' | 'SHARES_SECURITIES' | 'RESIDENTIAL_HOUSE';
  netConsideration: number; // Gross sale price minus transfer expenses (brokerage, stamp etc)
  longTermCapitalGain: number; // LTCG computed before exemption
  costOfNewResidentialHouse: number; // Amount invested or deposited in Capital Gains Account Scheme
  existingResidentialHousesCount: number; // Must be <= 1 on date of transfer
}

export interface Section54fResult {
  isEligible: boolean;
  disqualificationReason?: string;
  netConsideration: number;
  longTermCapitalGain: number;
  eligibleInvestmentCapped: number;
  isCappedAt10Crores: boolean;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  notes: string[];
}

export const SECTION_54F_STATUTORY_CAP = 100000000; // ₹10 Crores

export function calculateSection54fExemption(input: Section54fInput): Section54fResult {
  const notes: string[] = [];

  // Rule 1: Asset cannot be a residential house (residential house transfer falls under Section 54, not 54F)
  if (input.transferredAssetType === 'RESIDENTIAL_HOUSE') {
    return {
      isEligible: false,
      disqualificationReason:
        'Transfer of a residential house is governed by Section 54, not Section 54F. Section 54F applies strictly to non-residential long-term capital assets.',
      netConsideration: input.netConsideration,
      longTermCapitalGain: input.longTermCapitalGain,
      eligibleInvestmentCapped: 0,
      isCappedAt10Crores: false,
      exemptCapitalGain: 0,
      taxableCapitalGain: input.longTermCapitalGain,
      notes: ['Disqualified: Transferred asset was a residential house.'],
    };
  }

  // Rule 2: Cannot own more than 1 residential house on transfer date
  if (input.existingResidentialHousesCount > 1) {
    return {
      isEligible: false,
      disqualificationReason:
        'Taxpayer owns more than one residential house on the date of transfer. Section 54F(1) proviso explicitly disallows exemption if individual owns > 1 residential house.',
      netConsideration: input.netConsideration,
      longTermCapitalGain: input.longTermCapitalGain,
      eligibleInvestmentCapped: 0,
      isCappedAt10Crores: false,
      exemptCapitalGain: 0,
      taxableCapitalGain: input.longTermCapitalGain,
      notes: [`Disqualified: Taxpayer owns ${input.existingResidentialHousesCount} residential houses.`],
    };
  }

  // Rule 3: Budget 2023 ₹10 Crore ceiling on eligible investment
  const rawInvestment = Math.max(0, input.costOfNewResidentialHouse);
  const isCappedAt10Crores = rawInvestment > SECTION_54F_STATUTORY_CAP;
  const eligibleInvestmentCapped = Math.min(rawInvestment, SECTION_54F_STATUTORY_CAP);

  if (isCappedAt10Crores) {
    notes.push(
      'Finance Act 2023 statutory ceiling of ₹10 Crores applied to new residential house investment.',
    );
  }

  const netCons = Math.max(0, input.netConsideration);
  const ltcg = Math.max(0, input.longTermCapitalGain);

  let exemptCapitalGain = 0;
  if (netCons === 0) {
    exemptCapitalGain = 0;
  } else if (eligibleInvestmentCapped >= netCons) {
    // 100% exemption
    exemptCapitalGain = ltcg;
    notes.push('Full 100% LTCG exempt: Eligible investment equals or exceeds net sale consideration.');
  } else {
    // Proportional formula: LTCG * (Eligible Investment / Net Consideration)
    exemptCapitalGain = Math.round((ltcg * eligibleInvestmentCapped) / netCons);
    notes.push(
      `Proportional exemption applied: LTCG * (₹${eligibleInvestmentCapped.toLocaleString('en-IN')} / ₹${netCons.toLocaleString('en-IN')}).`,
    );
  }

  // Cap exempt gain to actual LTCG
  exemptCapitalGain = Math.min(exemptCapitalGain, ltcg);
  const taxableCapitalGain = ltcg - exemptCapitalGain;

  notes.push('Statutory Lock-in: New residential house must not be transferred within 3 years.');

  return {
    isEligible: true,
    netConsideration: netCons,
    longTermCapitalGain: ltcg,
    eligibleInvestmentCapped,
    isCappedAt10Crores,
    exemptCapitalGain,
    taxableCapitalGain,
    notes,
  };
}
