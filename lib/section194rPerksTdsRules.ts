/**
 * Feature 321: Section 194R TDS on Business Perks, Benefits & Incentive Trips (₹20,000 Threshold)
 *
 * Statutory References:
 * - Section 194R of the Income-tax Act, 1961 (inserted by Finance Act, 2022).
 * - CBDT Circular No. 12/2022 dated 16.06.2022 & Circular No. 18/2022 dated 13.09.2022.
 *
 * Key Statutory Rules:
 * 1. Scope: Any person providing to a resident any benefit or perquisite, whether convertible
 *    into money or not, arising from business or the exercise of a profession.
 * 2. Statutory Threshold: Aggregate value of benefits/perquisites > ₹20,000 in a financial year.
 * 3. Rate of TDS: 10% under Section 194R (20% if recipient lacks PAN under Section 206AA).
 * 4. Deductor Turnover Exemption: Individual / HUF deductor is exempt if business turnover
 *    <= ₹1 Crore or professional gross receipts <= ₹50 Lakhs in the immediately preceding FY.
 * 5. Perks Wholly in Kind: Under the first proviso to Section 194R, the deductor must ensure
 *    that tax has been paid (via advance tax challan ITNS 280 under Major Head 0021 / Minor Head 800)
 *    before releasing the perk to the beneficiary, or gross-up under Section 195A.
 * 6. Valuation: Fair Market Value (FMV) or purchase invoice cost including GST.
 */

export type PerkType =
  | 'DEALER_INCENTIVE_TRIP'
  | 'ELECTRONIC_GADGET_OR_VEHICLE'
  | 'INFLUENCER_FREE_SAMPLE_RETAINED'
  | 'REBATE_OR_COMMERCIAL_DISCOUNT' // Pure trade discounts are excluded
  | 'CASH_OR_GOLD_COIN_INCENTIVE';

export interface Section194rInput {
  perkType: PerkType;
  perkFairMarketValue: number;
  priorPerksGivenInSameFy: number;
  isBenefitWhollyInKind: boolean;
  hasRecipientValidPan: boolean;
  deductorIsIndividualOrHuf: boolean;
  deductorPrecedingYearTurnover: number; // In Rupees
  isPrecedingTurnoverProfessional: boolean;
}

export interface Section194rResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  perkValue: number;
  cumulativePerksInFy: number;
  tdsRatePercent: number;
  tdsAmount: number;
  isWhollyInKindGuardActive: boolean;
  advanceTaxChallanRequired: boolean;
  notes: string[];
}

export function calculateSection194rTds(input: Section194rInput): Section194rResult {
  const notes: string[] = [];
  const perkValue = Math.max(0, input.perkFairMarketValue);
  const cumulativePerksInFy = input.priorPerksGivenInSameFy + perkValue;

  // Rule 1: Trade discount / cash rebate exclusion under CBDT Circular 12/2022 Q&A 1
  if (input.perkType === 'REBATE_OR_COMMERCIAL_DISCOUNT') {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Cash discounts, sales discounts, and commercial rebates are explicitly excluded from Section 194R per CBDT Circular 12/2022.',
      perkValue,
      cumulativePerksInFy,
      tdsRatePercent: 0,
      tdsAmount: 0,
      isWhollyInKindGuardActive: false,
      advanceTaxChallanRequired: false,
      notes: ['Commercial sales discount / rebate: Outside Section 194R ambit.'],
    };
  }

  // Rule 2: Deductor turnover exemption for Individual/HUF
  if (input.deductorIsIndividualOrHuf) {
    const limit = input.isPrecedingTurnoverProfessional ? 5000000 : 10000000; // ₹50L profession / ₹1Cr business
    if (input.deductorPrecedingYearTurnover <= limit) {
      return {
        isTdsApplicable: false,
        exemptionGround: `Deductor turnover (₹${input.deductorPrecedingYearTurnover.toLocaleString('en-IN')}) in preceding FY is within statutory exemption threshold of ₹${limit.toLocaleString('en-IN')}.`,
        perkValue,
        cumulativePerksInFy,
        tdsRatePercent: 0,
        tdsAmount: 0,
        isWhollyInKindGuardActive: false,
        advanceTaxChallanRequired: false,
        notes: ['Deductor exempt under Section 194R proviso.'],
      };
    }
  }

  // Rule 3: Monetary threshold of ₹20,000 aggregate in FY
  if (cumulativePerksInFy <= 20000) {
    return {
      isTdsApplicable: false,
      exemptionGround: `Aggregate benefits in FY (₹${cumulativePerksInFy.toLocaleString('en-IN')}) do not exceed statutory ₹20,000 threshold.`,
      perkValue,
      cumulativePerksInFy,
      tdsRatePercent: 0,
      tdsAmount: 0,
      isWhollyInKindGuardActive: false,
      advanceTaxChallanRequired: false,
      notes: ['Under ₹20,000 statutory limit: No TDS deducted.'],
    };
  }

  // Rule 4: TDS Rate (10% normal, 20% without PAN)
  const rate = input.hasRecipientValidPan ? 10 : 20;
  // TDS is deducted on the current perk, or cumulative if crossing threshold now
  const taxableBase = input.priorPerksGivenInSameFy < 20000 ? cumulativePerksInFy : perkValue;
  const tdsAmount = Math.round((taxableBase * rate) / 100);

  // Rule 5: First Proviso - perk wholly in kind
  const isWhollyInKindGuardActive = input.isBenefitWhollyInKind;
  const advanceTaxChallanRequired = isWhollyInKindGuardActive;

  if (isWhollyInKindGuardActive) {
    notes.push(
      'First Proviso Guard Active: Benefit is wholly in kind. Deductor must obtain advance tax payment challan from beneficiary before handing over perk.',
    );
  } else {
    notes.push('Cash or partly cash benefit: TDS may be deducted directly from cash component.');
  }

  notes.push(
    input.hasRecipientValidPan
      ? 'Standard 10% TDS under Section 194R.'
      : 'Penal 20% TDS under Section 206AA due to invalid/missing PAN.',
  );

  return {
    isTdsApplicable: true,
    perkValue,
    cumulativePerksInFy,
    tdsRatePercent: rate,
    tdsAmount,
    isWhollyInKindGuardActive,
    advanceTaxChallanRequired,
    notes,
  };
}
