/**
 * Feature 203: Section 194S 1% TDS on Virtual Digital Asset (VDA / Crypto) Transfers
 * Reference: Section 194S & Section 115BBH of Income Tax Act 1961, CBDT Circular No. 13/2022.
 */

export interface Section194sCryptoInput {
  transferConsiderationAmount: number; // Gross sale price of crypto / NFT
  isSpecifiedPersonBuyer: boolean; // Individual/HUF with business turnover <= ₹1 Cr / profession <= ₹50L or no business income
  annualAggregateCryptoTransfersInFy: number;
  sellerHasPan: boolean;
  isPeerToPeerDirectTransfer: boolean; // P2P vs centralized exchange
}

export interface Section194sCryptoResult {
  isTdsApplicable: boolean;
  statutoryExemptionThreshold: number; // ₹50,000 for specified person, ₹10,000 for non-specified person
  tdsRate: number; // 1% standard, 20% penal under 206AA
  tdsDeductibleAmount: number;
  netPayoutToSeller: number;
  deductionResponsibility: "EXCHANGE_OR_BROKER" | "BUYER_DIRECT_P2P";
  lossOffsetAllowed: boolean; // Section 115BBH strictly prohibits offsetting losses against other income or crypto gains!
  regulatoryNotice: string;
}

export function calculateSection194sCryptoTds(
  input: Section194sCryptoInput
): Section194sCryptoResult {
  const {
    transferConsiderationAmount,
    isSpecifiedPersonBuyer,
    annualAggregateCryptoTransfersInFy,
    sellerHasPan,
    isPeerToPeerDirectTransfer,
  } = input;

  // Threshold: ₹50,000 for "Specified Persons" (most retail individuals), ₹10,000 for non-specified persons (corporates/audited firms)
  const threshold = isSpecifiedPersonBuyer ? 50000 : 10000;

  const isApplicable = annualAggregateCryptoTransfersInFy > threshold;
  const rate = !isApplicable ? 0 : sellerHasPan ? 1 : 20;
  const tdsAmount = isApplicable ? Math.round((transferConsiderationAmount * rate) / 100) : 0;

  return {
    isTdsApplicable: isApplicable,
    statutoryExemptionThreshold: threshold,
    tdsRate: rate,
    tdsDeductibleAmount: tdsAmount,
    netPayoutToSeller: transferConsiderationAmount - tdsAmount,
    deductionResponsibility: isPeerToPeerDirectTransfer ? "BUYER_DIRECT_P2P" : "EXCHANGE_OR_BROKER",
    lossOffsetAllowed: false, // Section 115BBH strictly bars loss offset
    regulatoryNotice: isApplicable
      ? sellerHasPan
        ? `1% TDS deducted under Section 194S on gross consideration of ₹${transferConsiderationAmount.toLocaleString()} (Threshold ₹${threshold.toLocaleString()} exceeded). Note: Under Sec 115BBH, 30% flat tax applies with ZERO loss offset.`
        : "Penal 20% TDS deducted under Section 206AA due to missing seller PAN."
      : `Aggregate annual crypto transfer (₹${annualAggregateCryptoTransfersInFy.toLocaleString()}) does not exceed the ₹${threshold.toLocaleString()} threshold. Zero TDS withheld.`,
  };
}
