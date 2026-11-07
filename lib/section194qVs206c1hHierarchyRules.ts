/**
 * Feature 305: Section 194Q vs 206C(1H) Buyer TDS vs Seller TCS Hierarchy Resolution Engine
 * 
 * Statutory Income Tax Act Cross-Matrix & Priority Rules:
 * - Section 194Q (Deduction of tax at source on payment for purchase of goods):
 *   - Buyer Turnover: Exceeds ₹10 Crores in the immediately preceding financial year.
 *   - Threshold: Aggregate purchases of goods from a resident seller exceeds ₹50,00,000 (₹50 Lakhs) in the financial year.
 *   - Rate: 0.1% on value exceeding ₹50 Lakhs (or 5% if seller PAN is missing u/s 206AA).
 *   - Timing: At the time of credit of sum or payment, whichever is earlier.
 * 
 * - Section 206C(1H) (Collection of tax at source on receipt of consideration for sale of goods):
 *   - Seller Turnover: Exceeds ₹10 Crores in the immediately preceding financial year.
 *   - Threshold: Aggregate sale consideration received from a buyer exceeds ₹50,00,000 (₹50 Lakhs) in the financial year.
 *   - Rate: 0.1% on receipt exceeding ₹50 Lakhs (or 1% if buyer PAN is missing u/s 206CC).
 *   - Timing: At the time of receipt of payment.
 * 
 * - Statutory Priority Rule under Section 206C(1H) Second Proviso:
 *   - "The provisions of this sub-section shall not apply, if the buyer is liable to deduct tax at source
 *     under any other provision of this Act on the goods purchased by him from the seller and has deducted such amount."
 *   - Hierarchy Outcome:
 *     Section 194Q has ABSOLUTE STATUTORY PRECEDENCE over Section 206C(1H)!
 *     If Buyer's turnover > ₹10 Cr, Buyer MUST deduct 0.1% TDS u/s 194Q.
 *     The Seller is expressly prohibited from collecting TCS u/s 206C(1H), avoiding dual tax withholding!
 */

export interface CommercialTransactionInput {
  buyerTurnoverPrecedingFy: number; // e.g. ₹15 Crores
  sellerTurnoverPrecedingFy: number; // e.g. ₹12 Crores
  transactionValue: number; // e.g. ₹70 Lakhs
  cumulativeFyPurchases: number; // e.g. ₹0
  hasValidSellerPan: boolean;
  hasValidBuyerPan: boolean;
}

export interface CommercialWithholdingResult {
  governingSection: "SECTION_194Q_TDS" | "SECTION_206C_1H_TCS" | "NEITHER_APPLIES";
  partyResponsibleForWithholding: "BUYER_DEDUCTS_TDS" | "SELLER_COLLECTS_TCS" | "NONE";
  effectiveRatePercent: number;
  taxableBaseAmountAbove50L: number;
  withholdingAmount: number;
  precedenceExplanation: string;
  panComplianceNotice: string;
  accountingGuidance: string[];
}

export const SEC_10_CRORE_TURNOVER_THRESHOLD = 100000000; // ₹10 Crores
export const SEC_50_LAKH_PURCHASE_THRESHOLD = 5000000; // ₹50 Lakhs
export const STANDARD_194Q_RATE = 0.1; // 0.1%
export const STANDARD_206C1H_RATE = 0.1; // 0.1%

export function resolve194QVs206C1HHierarchy(
  input: CommercialTransactionInput
): CommercialWithholdingResult {
  const {
    buyerTurnoverPrecedingFy,
    sellerTurnoverPrecedingFy,
    transactionValue,
    cumulativeFyPurchases,
    hasValidSellerPan,
    hasValidBuyerPan,
  } = input;

  const totalFyValue = cumulativeFyPurchases + transactionValue;
  const taxableBase = Math.max(0, totalFyValue - SEC_50_LAKH_PURCHASE_THRESHOLD);

  const buyerTurnoverExceeds10Cr = buyerTurnoverPrecedingFy > SEC_10_CRORE_TURNOVER_THRESHOLD;
  const sellerTurnoverExceeds10Cr = sellerTurnoverPrecedingFy > SEC_10_CRORE_TURNOVER_THRESHOLD;
  const isTransactionAbove50L = totalFyValue > SEC_50_LAKH_PURCHASE_THRESHOLD;

  const accountingGuidance: string[] = [];

  // If total purchase <= ₹50 Lakhs, neither applies
  if (!isTransactionAbove50L) {
    return {
      governingSection: "NEITHER_APPLIES",
      partyResponsibleForWithholding: "NONE",
      effectiveRatePercent: 0,
      taxableBaseAmountAbove50L: 0,
      withholdingAmount: 0,
      precedenceExplanation: `Total transaction value (₹${totalFyValue.toLocaleString(
        "en-IN"
      )}) is below ₹50 Lakhs threshold. Neither 194Q nor 206C(1H) applies.`,
      panComplianceNotice: "PAN verified. No withholding necessary.",
      accountingGuidance: ["Standard commercial trade invoice with zero withholding."],
    };
  }

  // Hierarchy Resolution:
  // Case A: Buyer turnover > 10 Cr -> Section 194Q overrides everything!
  if (buyerTurnoverExceeds10Cr) {
    const rate = hasValidSellerPan ? STANDARD_194Q_RATE : 5.0; // 5% penal rate u/s 206AA
    const amount = Math.round((taxableBase * rate) / 100);

    const precedence = sellerTurnoverExceeds10Cr
      ? "Both Buyer and Seller have turnover > ₹10 Cr. Second Proviso to Section 206C(1H) grants absolute precedence to Section 194Q. Buyer MUST deduct TDS; Seller shall NOT collect TCS."
      : "Buyer turnover > ₹10 Cr. Section 194Q applies. Buyer deducts 0.1% TDS on value exceeding ₹50 Lakhs.";

    accountingGuidance.push("Buyer must deduct TDS at the time of credit or payment, whichever is earlier.");
    accountingGuidance.push("Buyer must file quarterly Form 26Q and issue Form 16A to seller.");
    accountingGuidance.push("Seller should NOT add TCS to the tax invoice.");

    return {
      governingSection: "SECTION_194Q_TDS",
      partyResponsibleForWithholding: "BUYER_DEDUCTS_TDS",
      effectiveRatePercent: rate,
      taxableBaseAmountAbove50L: taxableBase,
      withholdingAmount: amount,
      precedenceExplanation: precedence,
      panComplianceNotice: hasValidSellerPan
        ? "Valid seller PAN on record (0.1% rate)."
        : "PENAL WARNING: Seller PAN missing. Section 206AA penal rate of 5.0% enforced!",
      accountingGuidance,
    };
  }

  // Case B: Buyer turnover <= 10 Cr, but Seller turnover > 10 Cr -> Section 206C(1H) applies!
  if (sellerTurnoverExceeds10Cr) {
    const rate = hasValidBuyerPan ? STANDARD_206C1H_RATE : 1.0; // 1% penal rate u/s 206CC
    const amount = Math.round((taxableBase * rate) / 100);

    accountingGuidance.push("Seller collects 0.1% TCS on receipt of consideration exceeding ₹50 Lakhs.");
    accountingGuidance.push("Seller files quarterly Form 27EQ and issues Form 27D TCS certificate to buyer.");

    return {
      governingSection: "SECTION_206C_1H_TCS",
      partyResponsibleForWithholding: "SELLER_COLLECTS_TCS",
      effectiveRatePercent: rate,
      taxableBaseAmountAbove50L: taxableBase,
      withholdingAmount: amount,
      precedenceExplanation:
        "Buyer turnover <= ₹10 Cr (exempt from 194Q), but Seller turnover > ₹10 Cr. Section 206C(1H) TCS applies on receipts exceeding ₹50 Lakhs.",
      panComplianceNotice: hasValidBuyerPan
        ? "Valid buyer PAN on record (0.1% TCS rate)."
        : "PENAL WARNING: Buyer PAN missing. Section 206CC penal rate of 1.0% TCS enforced!",
      accountingGuidance,
    };
  }

  // Case C: Neither turnover > 10 Cr
  return {
    governingSection: "NEITHER_APPLIES",
    partyResponsibleForWithholding: "NONE",
    effectiveRatePercent: 0,
    taxableBaseAmountAbove50L: taxableBase,
    withholdingAmount: 0,
    precedenceExplanation:
      "Neither Buyer nor Seller had turnover exceeding ₹10 Crores in the preceding financial year. Both 194Q and 206C(1H) are inapplicable.",
    panComplianceNotice: "Normal commercial transaction without tax withholding.",
    accountingGuidance: ["Both parties are exempt from Section 194Q and 206C(1H)."],
  };
}

