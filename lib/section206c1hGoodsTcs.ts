/**
 * Feature 225: Section 206C(1H) 0.1% TCS on Sale of Goods Exceeding ₹50 Lakhs
 * Reference: Section 206C(1H), Section 206CC, CBDT Circular No. 17/2020.
 */

export interface Section206c1hInput {
  sellerPrecedingYearBusinessTurnoverCrores: number; // Must exceed ₹10 Crores
  buyerReceiptConsiderationInFy: number; // Total money received from this buyer in the FY
  currentInvoiceReceiptAmount: number; // Receipt amount for current transaction
  buyerHasValidPanOrAadhaar: boolean;
  isExportOfGoods: boolean; // Exports exempt
  isGoodsSubjectToImportOrOtherTdsUnderAct: boolean; // Interplay with 194Q
}

export interface Section206c1hResult {
  isTcsApplicable: boolean;
  statutoryExemptionThreshold: number; // ₹50 Lakhs
  excessAmountSubjectToTcs: number;
  tcsRatePercent: number; // 0.1% standard, 1% if no PAN (Sec 206CC)
  tcsAmountToCollect: number;
  totalInvoiceWithTcs: number;
  complianceNotice: string;
}

const SECTION_206C1H_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection206c1hGoodsTcs(input: Section206c1hInput): Section206c1hResult {
  const {
    sellerPrecedingYearBusinessTurnoverCrores,
    buyerReceiptConsiderationInFy,
    currentInvoiceReceiptAmount,
    buyerHasValidPanOrAadhaar,
    isExportOfGoods,
    isGoodsSubjectToImportOrOtherTdsUnderAct,
  } = input;

  // Seller Eligibility: Total turnover of seller must exceed ₹10 Crores in the preceding financial year
  const isSellerEligible = sellerPrecedingYearBusinessTurnoverCrores > 10.0;

  // Exclusions:
  // 1. Export of goods out of India
  // 2. Goods on which buyer has deducted TDS under Section 194Q (194Q takes priority over 206C(1H))
  if (isExportOfGoods || isGoodsSubjectToImportOrOtherTdsUnderAct || !isSellerEligible) {
    let reason = "";
    if (!isSellerEligible) {
      reason = "Seller's preceding FY turnover does not exceed ₹10 Crores. Section 206C(1H) is not applicable.";
    } else if (isExportOfGoods) {
      reason = "Exports of goods out of India are explicitly excluded from Section 206C(1H) TCS.";
    } else {
      reason = "Buyer has deducted TDS under Section 194Q. Section 194Q takes precedence over 206C(1H).";
    }

    return {
      isTcsApplicable: false,
      statutoryExemptionThreshold: SECTION_206C1H_THRESHOLD,
      excessAmountSubjectToTcs: 0,
      tcsRatePercent: 0,
      tcsAmountToCollect: 0,
      totalInvoiceWithTcs: currentInvoiceReceiptAmount,
      complianceNotice: reason,
    };
  }

  // Threshold rule: TCS applies ONLY on the consideration received in excess of ₹50 Lakhs
  const cumulativeConsideration = buyerReceiptConsiderationInFy;
  if (cumulativeConsideration <= SECTION_206C1H_THRESHOLD) {
    return {
      isTcsApplicable: false,
      statutoryExemptionThreshold: SECTION_206C1H_THRESHOLD,
      excessAmountSubjectToTcs: 0,
      tcsRatePercent: 0,
      tcsAmountToCollect: 0,
      totalInvoiceWithTcs: currentInvoiceReceiptAmount,
      complianceNotice: `Aggregate sales receipts from buyer in FY (₹${cumulativeConsideration.toLocaleString()}) are within ₹50 Lakhs statutory threshold. No TCS required.`,
    };
  }

  // Compute the portion of current receipt that is beyond the ₹50L threshold
  const priorReceipts = cumulativeConsideration - currentInvoiceReceiptAmount;
  let taxableReceiptPortion = 0;
  if (priorReceipts >= SECTION_206C1H_THRESHOLD) {
    taxableReceiptPortion = currentInvoiceReceiptAmount;
  } else {
    taxableReceiptPortion = cumulativeConsideration - SECTION_206C1H_THRESHOLD;
  }

  // Rates: 0.1% if PAN/Aadhaar furnished; 1.0% under Section 206CC if no PAN/Aadhaar
  const tcsRate = buyerHasValidPanOrAadhaar ? 0.1 : 1.0;
  const tcsAmount = Math.round((taxableReceiptPortion * tcsRate) / 100);

  return {
    isTcsApplicable: true,
    statutoryExemptionThreshold: SECTION_206C1H_THRESHOLD,
    excessAmountSubjectToTcs: taxableReceiptPortion,
    tcsRatePercent: tcsRate,
    tcsAmountToCollect: tcsAmount,
    totalInvoiceWithTcs: currentInvoiceReceiptAmount + tcsAmount,
    complianceNotice: buyerHasValidPanOrAadhaar
      ? `0.1% TCS (₹${tcsAmount.toLocaleString()}) collected under Section 206C(1H) on consideration exceeding ₹50L (taxable portion: ₹${taxableReceiptPortion.toLocaleString()}).`
      : `Penal 1.0% TCS (₹${tcsAmount.toLocaleString()}) collected under Section 206CC due to missing buyer PAN/Aadhaar.`,
  };
}

