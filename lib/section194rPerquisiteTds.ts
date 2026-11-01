/**
 * Feature 201: Section 194R 10% TDS on Business Benefits / Perquisites (₹20k Threshold)
 * Reference: Section 194R of Income Tax Act 1961, CBDT Circular No. 12/2022 & 18/2022.
 */

export type BenefitType =
  | "DEALER_INCENTIVE_TRIP_OR_EVENT"
  | "FREE_ELECTRONIC_OR_VEHICLE_GIFT"
  | "SOCIAL_MEDIA_INFLUENCER_PRODUCT_RETAINED"
  | "CASH_OR_GOLD_COIN_BONUS"
  | "SALES_DISCOUNT_OR_CASH_REBATE"; // Sales discounts / rebates are explicitly excluded from 194R

export interface Section194rInput {
  recipientName: string;
  isIndividualOrHufBusinessPayerExceedingTurnoverLimit: boolean; // Payer must have turnover > ₹1 Cr (business) or > ₹50L (profession) in preceding FY
  aggregateValueInFy: number;
  benefitType: BenefitType;
  recipientHasPan: boolean;
}

export interface Section194rResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹20,000
  tdsRate: number; // 10% normal, 20% if no PAN (Sec 206AA)
  tdsAmountToDeductOrPay: number;
  isExcludedFrom194r: boolean;
  exclusionReason?: string;
  complianceInstructions: string;
}

const SECTION_194R_THRESHOLD = 20000; // ₹20,000 threshold

export function calculateSection194rPerquisiteTds(input: Section194rInput): Section194rResult {
  const {
    isIndividualOrHufBusinessPayerExceedingTurnoverLimit,
    aggregateValueInFy,
    benefitType,
    recipientHasPan,
  } = input;

  // Exclusion 1: Cash discounts, commercial trade discounts, and rebates are EXCLUDED under Circular 12/2022
  if (benefitType === "SALES_DISCOUNT_OR_CASH_REBATE") {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194R_THRESHOLD,
      tdsRate: 0,
      tdsAmountToDeductOrPay: 0,
      isExcludedFrom194r: true,
      exclusionReason:
        "Sales discounts, commercial trade discounts, and rebates are specifically exempted from Section 194R under CBDT Circular 12/2022.",
      complianceInstructions: "Zero TDS applicable. Standard commercial discount accounting applies.",
    };
  }

  // Exclusion 2: Payer turnover exemption (individual/HUF whose turnover did not exceed ₹1 Cr / ₹50 Lakhs in preceding year)
  if (!isIndividualOrHufBusinessPayerExceedingTurnoverLimit) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194R_THRESHOLD,
      tdsRate: 0,
      tdsAmountToDeductOrPay: 0,
      isExcludedFrom194r: true,
      exclusionReason:
        "Payer is an individual/HUF whose turnover was within statutory thresholds (<= ₹1 Cr business / ₹50L profession) in the preceding FY.",
      complianceInstructions: "Exempt from deducting Section 194R TDS due to payer threshold exemption.",
    };
  }

  // Exclusion 3: Aggregate benefit in the financial year does not exceed ₹20,000
  if (aggregateValueInFy <= SECTION_194R_THRESHOLD) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194R_THRESHOLD,
      tdsRate: 0,
      tdsAmountToDeductOrPay: 0,
      isExcludedFrom194r: false,
      complianceInstructions: `Aggregate value of benefits (₹${aggregateValueInFy.toLocaleString()}) does not exceed the ₹20,000 annual threshold. No TDS required.`,
    };
  }

  // TDS applies: 10% standard rate, or 20% penal rate under Section 206AA if no PAN
  const rate = recipientHasPan ? 10 : 20;
  const tdsAmount = Math.round((aggregateValueInFy * rate) / 100);

  return {
    isTdsApplicable: true,
    statutoryThreshold: SECTION_194R_THRESHOLD,
    tdsRate: rate,
    tdsAmountToDeductOrPay: tdsAmount,
    isExcludedFrom194r: false,
    complianceInstructions: recipientHasPan
      ? `10% TDS (₹${tdsAmount.toLocaleString()}) applies under Section 194R on total perquisite value of ₹${aggregateValueInFy.toLocaleString()}. If benefit is provided in kind, payer must verify tax is deposited before release.`
      : "Penal 20% TDS applies under Section 206AA due to missing recipient PAN.",
  };
}
