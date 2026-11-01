export interface CapitalGainsReinvestmentInput {
  assetTypeSold: "residential_house" | "other_asset_land_gold_equity";
  netSaleConsiderationInr: number; // e.g. ₹1,20,00,000
  longTermCapitalGainsInr: number; // e.g. ₹50,00,000
  reinvestmentAmountInNewHouseInr: number; // e.g. ₹80,00,000
  cgasDepositInr?: number; // Capital Gains Account Scheme deposit before ITR filing
  reinvestmentTimelineMonths: number; // within 24 months for purchase, 36 months for construction
  ownsMoreThanOneHouseAtSale?: boolean; // Section 54F disqualifier if >1 house
}

export interface Section54Report {
  applicableSection: "Section 54 (Residential)" | "Section 54F (Any Capital Asset)";
  isEligible: boolean;
  exemptCapitalGainsInr: number;
  taxableCapitalGainsInr: number;
  taxSavedAt12_5PctInr: number; // Budget 2024 revised 12.5% LTCG
  cgasRequiredDepositInr: number;
  reinvestmentDeadlineText: string;
  verdict: string;
}

export const SECTION_54_MAX_CAP = 100000000; // ₹10 Crore maximum exemption cap under Finance Act 2023

/**
 * Calculates Section 54 / 54F Long-Term Capital Gains (LTCG) Residential Reinvestment Exemption.
 */
export function calculateSection54CapitalGains(
  input: CapitalGainsReinvestmentInput
): Section54Report {
  const isResidential = input.assetTypeSold === "residential_house";
  const netConsideration = Math.max(1, input.netSaleConsiderationInr);
  const ltcg = Math.max(0, input.longTermCapitalGainsInr);
  const totalReinvested =
    Math.min(SECTION_54_MAX_CAP, Math.max(0, input.reinvestmentAmountInNewHouseInr) + Math.max(0, input.cgasDepositInr || 0));

  let isEligible = true;
  let verdict = "Eligible for capital gains tax exemption.";

  if (!isResidential && input.ownsMoreThanOneHouseAtSale === true) {
    isEligible = false;
    verdict = "Ineligible under Section 54F: Seller owns more than 1 residential house on transfer date.";
  }

  let exemptLtcg = 0;

  if (!isEligible) {
    exemptLtcg = 0;
  } else if (isResidential) {
    // Section 54: Exemption = Min(LTCG, Reinvested Amount) up to ₹10 Crores
    exemptLtcg = Math.min(ltcg, totalReinvested);
  } else {
    // Section 54F: Proportional formula: (Reinvested / Net Consideration) * LTCG
    const proportion = Math.min(1, totalReinvested / netConsideration);
    exemptLtcg = Math.round(ltcg * proportion);
  }

  const taxableLtcg = Math.max(0, ltcg - exemptLtcg);
  const taxSaved = Math.round(exemptLtcg * 0.125); // 12.5% LTCG rate

  return {
    applicableSection: isResidential
      ? "Section 54 (Residential)"
      : "Section 54F (Any Capital Asset)",
    isEligible,
    exemptCapitalGainsInr: exemptLtcg,
    taxableCapitalGainsInr: taxableLtcg,
    taxSavedAt12_5PctInr: taxSaved,
    cgasRequiredDepositInr: Math.max(0, totalReinvested - (input.reinvestmentAmountInNewHouseInr || 0)),
    reinvestmentDeadlineText:
      input.reinvestmentTimelineMonths <= 24
        ? "Within 2 years of sale for completed house purchase."
        : "Within 3 years of sale for house construction.",
    verdict,
  };
}

