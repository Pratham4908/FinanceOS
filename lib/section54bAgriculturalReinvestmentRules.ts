/**
 * Feature 289: Section 54B Capital Gains Exemption for Urban Agricultural Land Reinvestment
 * 
 * Statutory Income Tax Act Provisions:
 * - Eligibility: Individual or Hindu Undivided Family (HUF).
 * - Transfer Asset: Capital asset being land used by the assessee or a parent of theirs (or by HUF)
 *   for agricultural purposes for a period of at least two (2) years immediately preceding the date of transfer.
 *   Note: Urban agricultural land is a capital asset under Section 2(14)(iii); rural agricultural land is exempt altogether.
 * - Reinvestment Requirement: Assessee must, within a period of two (2) years after the date of transfer,
 *   purchase any other land for being used for agricultural purposes (can be rural or urban).
 * - Exemption quantum:
 *   - If Capital Gain <= Cost of new agricultural land: Entire capital gain is EXEMPT.
 *   - If Capital Gain > Cost of new agricultural land: Capital Gain minus Cost of new land is TAXABLE.
 * - Capital Gains Account Scheme (CGAS) 1988:
 *   - If the new agricultural land is not purchased before the due date of filing ITR under Section 139(1),
 *     the unutilized capital gain amount must be deposited in an approved CGAS account.
 * - Lock-in Restriction:
 *   - New land must not be transferred within three (3) years from date of acquisition.
 *   - If transferred within 3 years, cost of acquisition is reduced by exempt capital gains, increasing short-term gain.
 */

export interface Section54bInput {
  netSaleConsideration: number;
  indexedOrDirectCostOfAcquisition: number; // Cost of transferred land
  wasUsedForAgricultureAtLeast2Years: boolean;
  costOfNewAgriculturalLandPurchased: number;
  amountDepositedInCgasBeforeItrDueDate: number;
  holdingPeriodMonthsOfTransferredLand: number; // To differentiate STCG vs LTCG
  isIndividualOrHuf: boolean;
  isUrbanAgriculturalLand: boolean; // Rural land is not even a capital asset
}

export interface Section54bResult {
  isEligibleForSection54B: boolean;
  isRuralLandCompletelyTaxFree: boolean;
  capitalGainType: "STCG" | "LTCG" | "EXEMPT_RURAL_ASSET";
  totalCapitalGainGenerated: number;
  eligibleInvestmentTotal: number;
  exemptCapitalGainUnder54B: number;
  netTaxableCapitalGain: number;
  threeYearLockInWarning: string;
  cgasComplianceNote?: string;
  disqualificationReasons: string[];
}

export function evaluateSection54bExemption(input: Section54bInput): Section54bResult {
  const {
    netSaleConsideration,
    indexedOrDirectCostOfAcquisition,
    wasUsedForAgricultureAtLeast2Years,
    costOfNewAgriculturalLandPurchased,
    amountDepositedInCgasBeforeItrDueDate,
    holdingPeriodMonthsOfTransferredLand,
    isIndividualOrHuf,
    isUrbanAgriculturalLand,
  } = input;

  const disqualificationReasons: string[] = [];

  // Rural agricultural land check: under Section 2(14)(iii), rural agricultural land is NOT a capital asset!
  if (!isUrbanAgriculturalLand) {
    return {
      isEligibleForSection54B: false,
      isRuralLandCompletelyTaxFree: true,
      capitalGainType: "EXEMPT_RURAL_ASSET",
      totalCapitalGainGenerated: 0,
      eligibleInvestmentTotal: 0,
      exemptCapitalGainUnder54B: 0,
      netTaxableCapitalGain: 0,
      threeYearLockInWarning: "No lock-in applicable as rural agricultural land is not a capital asset under Section 2(14).",
      disqualificationReasons: [
        "Rural agricultural land is completely excluded from capital assets under Section 2(14)(iii). Entire receipt is non-taxable.",
      ],
    };
  }

  // Assess individual or HUF requirement
  if (!isIndividualOrHuf) {
    disqualificationReasons.push("Section 54B is available only to Individuals and HUFs. Corporate entities/firms cannot claim.");
  }

  // 2-year prior agricultural use requirement
  if (!wasUsedForAgricultureAtLeast2Years) {
    disqualificationReasons.push(
      "Mandatory statutory requirement not met: Land was NOT used for agricultural purposes by assessee/parents for at least 2 years prior to transfer."
    );
  }

  const rawGain = Math.max(0, netSaleConsideration - indexedOrDirectCostOfAcquisition);
  const capitalGainType: "STCG" | "LTCG" = holdingPeriodMonthsOfTransferredLand >= 24 ? "LTCG" : "STCG";

  if (disqualificationReasons.length > 0) {
    return {
      isEligibleForSection54B: false,
      isRuralLandCompletelyTaxFree: false,
      capitalGainType,
      totalCapitalGainGenerated: rawGain,
      eligibleInvestmentTotal: 0,
      exemptCapitalGainUnder54B: 0,
      netTaxableCapitalGain: rawGain,
      threeYearLockInWarning: "N/A - Exemption denied.",
      disqualificationReasons,
    };
  }

  // Eligible investments = new land purchase + CGAS deposit
  const eligibleInvestmentTotal =
    Math.max(0, costOfNewAgriculturalLandPurchased) +
    Math.max(0, amountDepositedInCgasBeforeItrDueDate);

  const exemptCapitalGainUnder54B = Math.min(rawGain, eligibleInvestmentTotal);
  const netTaxableCapitalGain = Math.max(0, rawGain - exemptCapitalGainUnder54B);

  let cgasComplianceNote: string | undefined;
  if (amountDepositedInCgasBeforeItrDueDate > 0) {
    cgasComplianceNote = `₹${amountDepositedInCgasBeforeItrDueDate.toLocaleString("en-IN")} deposited in CGAS 1988 must be utilized to purchase new agricultural land within 2 years from original transfer date, or it will be taxed under Section 54B(2).`;
  }

  return {
    isEligibleForSection54B: true,
    isRuralLandCompletelyTaxFree: false,
    capitalGainType,
    totalCapitalGainGenerated: rawGain,
    eligibleInvestmentTotal,
    exemptCapitalGainUnder54B,
    netTaxableCapitalGain,
    threeYearLockInWarning:
      "Statutory 3-Year Lock-in: If the new agricultural land is transferred within 3 years of purchase, the exempt gain of ₹" +
      exemptCapitalGainUnder54B.toLocaleString("en-IN") +
      " will be deducted from its cost of acquisition.",
    cgasComplianceNote,
    disqualificationReasons: [],
  };
}

