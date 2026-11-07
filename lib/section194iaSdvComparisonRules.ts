/**
 * Feature 300: Section 194-IA 1% TDS on Property Transfer - Stamp Duty Value vs Consideration Rule
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 194-IA of the Income-tax Act, 1961.
 * - Prior to Finance Act 2022: TDS of 1% was deducted on the consideration amount paid.
 * - Finance Act 2022 Amendment (Effective 1st April 2022):
 *   - TDS of 1% must be deducted on the HIGHER of:
 *     (a) The actual consideration paid or payable for the transfer of immovable property; OR
 *     (b) The Stamp Duty Value (SDV) of such property adopted by the state stamp authority.
 * - Threshold under Section 194-IA(2):
 *   - If BOTH the consideration AND the SDV are less than ₹50,00,000 (₹50 Lakhs), NO TDS is deductible.
 *   - If EITHER the consideration OR the SDV is ₹50,00,000 or more, TDS applies!
 * - Base for 1% TDS: The higher of consideration and SDV.
 * - Exemption: Transfer of rural agricultural land is completely exempt from Section 194-IA.
 * - Compliance:
 *   - Form 26QB challan-cum-statement filed by transferee within 30 days from the end of the month of deduction.
 *   - Form 16B TDS Certificate issued to transferor within 15 days of filing Form 26QB.
 *   - Section 234E late fee of ₹200/day for default in filing Form 26QB.
 *   - Penal rate: 20% under Section 206AA if seller lacks valid PAN.
 */

export interface Section194iaSdvInput {
  actualSaleConsideration: number;
  stampDutyValue: number;
  isRuralAgriculturalLand: boolean;
  hasValidSellerPan: boolean;
}

export interface Section194iaSdvResult {
  isTdsApplicable: boolean;
  actualConsideration: number;
  stampDutyValue: number;
  baseAmountForTds: number;
  baseChosenDescription: "CONSIDERATION_IS_HIGHER" | "STAMP_DUTY_VALUE_IS_HIGHER" | "EQUAL" | "EXEMPT";
  tdsRatePercent: number;
  tdsAmountToDeduct: number;
  netPayableToSeller: number;
  statutoryThreshold: number;
  isExemptRuralLand: boolean;
  isPenalRateUnder206AA: boolean;
  statutoryNotes: string[];
}

export const SEC_194IA_THRESHOLD = 5000000; // ₹50 Lakhs
export const SEC_194IA_STANDARD_RATE = 1.0; // 1%

export function evaluateSection194iaSdvTds(input: Section194iaSdvInput): Section194iaSdvResult {
  const { actualSaleConsideration, stampDutyValue, isRuralAgriculturalLand, hasValidSellerPan } =
    input;

  const statutoryNotes: string[] = [];

  // 1. Rural Agricultural Land check
  if (isRuralAgriculturalLand) {
    return {
      isTdsApplicable: false,
      actualConsideration: actualSaleConsideration,
      stampDutyValue,
      baseAmountForTds: 0,
      baseChosenDescription: "EXEMPT",
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToSeller: actualSaleConsideration,
      statutoryThreshold: SEC_194IA_THRESHOLD,
      isExemptRuralLand: true,
      isPenalRateUnder206AA: false,
      statutoryNotes: [
        "Section 194-IA(1) Explanation: Immovable property expressly excludes agricultural land in rural areas.",
      ],
    };
  }

  // 2. Threshold check: Is either Consideration OR SDV >= ₹50,00,000?
  const higherAmount = Math.max(actualSaleConsideration, stampDutyValue);
  const isAboveThreshold = higherAmount >= SEC_194IA_THRESHOLD;

  let baseChosen: "CONSIDERATION_IS_HIGHER" | "STAMP_DUTY_VALUE_IS_HIGHER" | "EQUAL" = "EQUAL";
  if (actualSaleConsideration > stampDutyValue) {
    baseChosen = "CONSIDERATION_IS_HIGHER";
  } else if (stampDutyValue > actualSaleConsideration) {
    baseChosen = "STAMP_DUTY_VALUE_IS_HIGHER";
  }

  if (!isAboveThreshold) {
    statutoryNotes.push(
      `Both consideration (₹${actualSaleConsideration.toLocaleString(
        "en-IN"
      )}) and SDV (₹${stampDutyValue.toLocaleString("en-IN")}) are below ₹${SEC_194IA_THRESHOLD.toLocaleString(
        "en-IN"
      )}. Zero TDS required under Section 194-IA(2).`
    );

    return {
      isTdsApplicable: false,
      actualConsideration: actualSaleConsideration,
      stampDutyValue,
      baseAmountForTds: 0,
      baseChosenDescription: baseChosen,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToSeller: actualSaleConsideration,
      statutoryThreshold: SEC_194IA_THRESHOLD,
      isExemptRuralLand: false,
      isPenalRateUnder206AA: false,
      statutoryNotes,
    };
  }

  // 3. PAN validation & Rate determination
  const isPenal = !hasValidSellerPan;
  const rate = isPenal ? 20.0 : SEC_194IA_STANDARD_RATE;
  const tdsAmount = Math.round((higherAmount * rate) / 100);

  if (baseChosen === "STAMP_DUTY_VALUE_IS_HIGHER") {
    statutoryNotes.push(
      `Finance Act 2022 Mandate: SDV (₹${stampDutyValue.toLocaleString(
        "en-IN"
      )}) is higher than sale agreement consideration (₹${actualSaleConsideration.toLocaleString(
        "en-IN"
      )}). TDS is calculated on the higher Stamp Duty Value.`
    );
  } else {
    statutoryNotes.push(
      `TDS calculated on actual consideration of ₹${actualSaleConsideration.toLocaleString("en-IN")}.`
    );
  }

  if (isPenal) {
    statutoryNotes.push(
      "Section 206AA: Seller PAN is invalid or missing. Penal TDS rate of 20% enforced."
    );
  } else {
    statutoryNotes.push(`Standard 1% TDS of ₹${tdsAmount.toLocaleString("en-IN")} must be withheld.`);
  }

  statutoryNotes.push(
    "File Form 26QB electronic challan within 30 days from month end to avoid Section 234E late fee (₹200/day)."
  );

  return {
    isTdsApplicable: true,
    actualConsideration: actualSaleConsideration,
    stampDutyValue,
    baseAmountForTds: higherAmount,
    baseChosenDescription: baseChosen,
    tdsRatePercent: rate,
    tdsAmountToDeduct: tdsAmount,
    netPayableToSeller: actualSaleConsideration - tdsAmount,
    statutoryThreshold: SEC_194IA_THRESHOLD,
    isExemptRuralLand: false,
    isPenalRateUnder206AA: isPenal,
    statutoryNotes,
  };
}

