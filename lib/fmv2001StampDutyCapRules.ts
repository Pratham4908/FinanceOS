/**
 * Feature 267: Section 55(2)(b)(ii) FY 2001-02 Fair Market Value Base Reset & Stamp Duty Value Cap Engine
 * Reference: Section 55(2)(b)(ii) of Income Tax Act 1961, Finance Act 2020, CBDT Notification No. 44/2020.
 */

export interface Fmv2001CapInput {
  actualOriginalPurchaseCost: number; // e.g. ₹1,20,000 in 1985
  fairMarketValueAsOnApril1_2001: number; // e.g. ₹25,00,000 (claimed by registered valuer)
  stampDutyCircleRateAsOnApril1_2001: number; // e.g. ₹18,00,000
  yearOfSaleCii: number; // e.g. 363 (FY 2024-25)
  isAssetImmovableLandOrBuilding: boolean;
}

export interface Fmv2001CapResult {
  statutoryBaseCii: number; // Base CII for 2001-02 is 100
  isFmvCappedByStampDutyValue: boolean;
  adoptedBaseCostOfAcquisition: number; // Max(Actual Cost, Min(FMV, SDV))
  indexedCostOfAcquisition: number; // Adopted Cost * (Sale CII / 100)
  taxableCapitalGainShieldAmount: number; // Extra indexation benefit over original cost
  statutoryFormulaExplanation: string;
  complianceGuidance: string;
}

const BASE_YEAR_CII = 100; // FY 2001-02 CII = 100

export function evaluateFmv2001BaseReset(input: Fmv2001CapInput): Fmv2001CapResult {
  const {
    actualOriginalPurchaseCost,
    fairMarketValueAsOnApril1_2001,
    stampDutyCircleRateAsOnApril1_2001,
    yearOfSaleCii,
    isAssetImmovableLandOrBuilding,
  } = input;

  let effectiveFmv = fairMarketValueAsOnApril1_2001;
  let isCapped = false;

  if (isAssetImmovableLandOrBuilding) {
    if (fairMarketValueAsOnApril1_2001 > stampDutyCircleRateAsOnApril1_2001) {
      effectiveFmv = stampDutyCircleRateAsOnApril1_2001;
      isCapped = true;
    }
  }

  // Deemed base cost under Section 55(2)(b)(ii) is higher of actual cost or effective FMV
  const adoptedCost = Math.max(actualOriginalPurchaseCost, effectiveFmv);

  // Indexed cost calculation: Adopted Cost * (CII_sale / 100)
  const indexedCost = Math.round((adoptedCost * yearOfSaleCii) / BASE_YEAR_CII);
  const baselineIndexedCost = Math.round((actualOriginalPurchaseCost * yearOfSaleCii) / BASE_YEAR_CII);
  const shieldAmount = Math.max(0, indexedCost - baselineIndexedCost);

  let formulaNotes = '';
  if (isCapped) {
    formulaNotes = `Finance Act 2020 Proviso Applied: Registered Valuer FMV (₹${fairMarketValueAsOnApril1_2001.toLocaleString()}) capped at April 1, 2001 Stamp Duty Value (₹${stampDutyCircleRateAsOnApril1_2001.toLocaleString()}).`;
  } else {
    formulaNotes = `Full FMV (₹${fairMarketValueAsOnApril1_2001.toLocaleString()}) accepted as it does not exceed 2001 Stamp Duty Value (₹${stampDutyCircleRateAsOnApril1_2001.toLocaleString()}).`;
  }

  return {
    statutoryBaseCii: BASE_YEAR_CII,
    isFmvCappedByStampDutyValue: isCapped,
    adoptedBaseCostOfAcquisition: adoptedCost,
    indexedCostOfAcquisition: indexedCost,
    taxableCapitalGainShieldAmount: shieldAmount,
    statutoryFormulaExplanation: formulaNotes,
    complianceGuidance: `Deemed Base Cost: ₹${adoptedCost.toLocaleString()} indexed to FY 2024-25 (CII ${yearOfSaleCii}) yields Indexed Cost of ₹${indexedCost.toLocaleString()}. Reduces taxable LTCG by shielding ₹${shieldAmount.toLocaleString()} more than historical purchase price.`,
  };
}

