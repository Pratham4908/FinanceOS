/**
 * Feature 259: Section 194S 1% TDS on Virtual Digital Asset (VDA / Crypto) Transfers
 * Reference: Section 194S of Income Tax Act 1961, Finance Act 2022, Circular No. 13/2022 & 14/2022.
 */

export interface Section194sInput {
  transactionConsiderationAmount: number; // e.g. ₹60,000
  aggregateConsiderationInFySoFar: number; // Prior crypto purchases from/with this party
  isBuyerSpecifiedPerson: boolean; // Individual/HUF without business income or turnover <= 1Cr (business) / 50L (profession)
  isExchangeFacilitatedTransaction: boolean; // Centralized exchange (CoinDCX/WazirX) vs P2P
  sellerHasValidPan: boolean;
}

export interface Section194sResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹50,000 for specified persons; ₹10,000 for others
  cumulativeConsiderationInFy: number;
  tdsRatePercent: number; // 1% standard; 20% if no PAN (Sec 206AA)
  tdsAmountToDeduct: number;
  netPayoutToSeller: number;
  complianceFilingForm: 'EXCHANGE_CONSOLIDATED_26Q' | 'BUYER_P2P_FORM_26QE' | 'NONE';
  complianceGuidance: string;
}

const SPECIFIED_PERSON_THRESHOLD = 50000; // ₹50,000
const GENERAL_PERSON_THRESHOLD = 10000; // ₹10,000

export function calculateSection194sCryptoTds(input: Section194sInput): Section194sResult {
  const {
    transactionConsiderationAmount,
    aggregateConsiderationInFySoFar,
    isBuyerSpecifiedPerson,
    isExchangeFacilitatedTransaction,
    sellerHasValidPan,
  } = input;

  const threshold = isBuyerSpecifiedPerson ? SPECIFIED_PERSON_THRESHOLD : GENERAL_PERSON_THRESHOLD;
  const cumulativeConsideration = aggregateConsiderationInFySoFar + transactionConsiderationAmount;
  const exceedsThreshold = cumulativeConsideration > threshold;

  const rate = sellerHasValidPan ? 1.0 : 20.0;
  const tdsAmount = exceedsThreshold ? Math.round((transactionConsiderationAmount * rate) / 100) : 0;
  const netPayout = transactionConsiderationAmount - tdsAmount;

  let filingForm: 'EXCHANGE_CONSOLIDATED_26Q' | 'BUYER_P2P_FORM_26QE' | 'NONE' = 'NONE';
  if (exceedsThreshold) {
    filingForm = isExchangeFacilitatedTransaction ? 'EXCHANGE_CONSOLIDATED_26Q' : 'BUYER_P2P_FORM_26QE';
  }

  let guidance = '';
  if (!exceedsThreshold) {
    guidance = `Safe harbor: Cumulative VDA consideration of ₹${cumulativeConsideration.toLocaleString()} is within the statutory ₹${threshold.toLocaleString()} threshold. Zero TDS under Section 194S.`;
  } else if (isExchangeFacilitatedTransaction) {
    guidance = `Section 194S 1% TDS (₹${tdsAmount.toLocaleString()}) withheld by registered Crypto Exchange and reported in Form 26Q. Credit visible in seller's AIS / Form 26AS.`;
  } else {
    guidance = `P2P Crypto Transfer Alert: Buyer is legally obligated to deduct 1% TDS (₹${tdsAmount.toLocaleString()}) and remit via challan-cum-statement Form 26QE within 30 days of month-end to avoid Section 201 interest and Section 271C penalties.`;
  }

  return {
    isTdsApplicable: exceedsThreshold,
    statutoryThreshold: threshold,
    cumulativeConsiderationInFy: cumulativeConsideration,
    tdsRatePercent: exceedsThreshold ? rate : 0,
    tdsAmountToDeduct: tdsAmount,
    netPayoutToSeller: netPayout,
    complianceFilingForm: filingForm,
    complianceGuidance: guidance,
  };
}

