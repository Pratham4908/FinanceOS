/**
 * Feature 234: Section 194Q 0.1% TDS on Purchase of Goods Exceeding ₹50 Lakhs (Buyer Side vs 206C(1H))
 * Reference: Section 194Q, Section 206AA, CBDT Circular No. 13/2021.
 */

export interface Section194qInput {
  buyerPrecedingYearTurnoverCrores: number; // Must exceed ₹10 Crores
  aggregatePurchasesFromSellerInFy: number; // Total purchases from this seller
  currentInvoicePurchaseAmount: number;
  sellerHasValidPan: boolean;
  isPurchaseOfServices: boolean; // 194Q applies only to goods (services covered by 194C/194J)
  isImportOfGoodsFromAbroad: boolean; // Imports exempt from 194Q
}

export interface Section194qResult {
  isSection194qApplicable: boolean;
  statutoryThreshold: number; // ₹50 Lakhs
  excessPurchaseSubjectToTds: number;
  tdsRatePercent: number; // 0.1% or 5% without PAN
  tdsAmountToDeduct: number;
  netPayableToSeller: number;
  overridesSection206c1h: boolean; // True: seller must not collect TCS
  complianceGuidance: string;
}

const SECTION_194Q_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection194qGoodsPurchaseTds(
  input: Section194qInput
): Section194qResult {
  const {
    buyerPrecedingYearTurnoverCrores,
    aggregatePurchasesFromSellerInFy,
    currentInvoicePurchaseAmount,
    sellerHasValidPan,
    isPurchaseOfServices,
    isImportOfGoodsFromAbroad,
  } = input;

  const isBuyerEligible = buyerPrecedingYearTurnoverCrores > 10.0;

  if (!isBuyerEligible || isPurchaseOfServices || isImportOfGoodsFromAbroad) {
    let reason = "";
    if (!isBuyerEligible) {
      reason = "Buyer's preceding FY turnover <= ₹10 Crores. Section 194Q is not applicable.";
    } else if (isPurchaseOfServices) {
      reason = "Purchase of services is outside Section 194Q (governed by Section 194C/194J).";
    } else {
      reason = "Import of goods from outside India is excluded from Section 194Q TDS.";
    }

    return {
      isSection194qApplicable: false,
      statutoryThreshold: SECTION_194Q_THRESHOLD,
      excessPurchaseSubjectToTds: 0,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToSeller: currentInvoicePurchaseAmount,
      overridesSection206c1h: false,
      complianceGuidance: reason,
    };
  }

  if (aggregatePurchasesFromSellerInFy <= SECTION_194Q_THRESHOLD) {
    return {
      isSection194qApplicable: false,
      statutoryThreshold: SECTION_194Q_THRESHOLD,
      excessPurchaseSubjectToTds: 0,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayableToSeller: currentInvoicePurchaseAmount,
      overridesSection206c1h: false,
      complianceGuidance: `Aggregate purchases from this seller in FY (₹${aggregatePurchasesFromSellerInFy.toLocaleString()}) are within statutory ₹50 Lakhs threshold. No TDS under Section 194Q.`,
    };
  }

  // Calculate the portion of the current invoice exceeding the threshold
  const priorPurchases = aggregatePurchasesFromSellerInFy - currentInvoicePurchaseAmount;
  let taxableInvoicePortion = 0;
  if (priorPurchases >= SECTION_194Q_THRESHOLD) {
    taxableInvoicePortion = currentInvoicePurchaseAmount;
  } else {
    taxableInvoicePortion = aggregatePurchasesFromSellerInFy - SECTION_194Q_THRESHOLD;
  }

  // Rate: 0.1% standard, 5% under Section 206AA if seller has no PAN
  const rate = sellerHasValidPan ? 0.1 : 5.0;
  const tdsAmount = Math.round((taxableInvoicePortion * rate) / 100);

  return {
    isSection194qApplicable: true,
    statutoryThreshold: SECTION_194Q_THRESHOLD,
    excessPurchaseSubjectToTds: taxableInvoicePortion,
    tdsRatePercent: rate,
    tdsAmountToDeduct: tdsAmount,
    netPayableToSeller: currentInvoicePurchaseAmount - tdsAmount,
    overridesSection206c1h: true, // Crucial CBDT circular mandate
    complianceGuidance: sellerHasValidPan
      ? `0.1% TDS (₹${tdsAmount.toLocaleString()}) deducted under Section 194Q on ₹${taxableInvoicePortion.toLocaleString()} purchase exceeding ₹50L. CBDT Priority Rule: This 194Q TDS supersedes Section 206C(1H); seller is legally barred from collecting TCS.`
      : `Penal 5.0% TDS (₹${tdsAmount.toLocaleString()}) withheld under Section 206AA due to missing seller PAN.`,
  };
}

