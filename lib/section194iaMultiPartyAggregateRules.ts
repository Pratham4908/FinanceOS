/**
 * Feature 277: Section 194-IA Multi-Buyer & Multi-Seller Aggregate Threshold & Form 26QB Allocator
 * Reference: Section 194-IA of Income Tax Act 1961, Finance (No. 2) Act 2024 amendment (w.e.f. Oct 1, 2024).
 */

export interface BuyerSellerParty {
  id: string;
  name: string;
  pan: string;
  sharePercentage: number; // e.g. 50%
}

export interface MultiPartyPropertyInput {
  totalPropertyAgreedConsideration: number; // e.g. ₹80,00,000
  totalStampDutyValue: number; // e.g. ₹85,00,000
  buyers: BuyerSellerParty[]; // e.g. Husband (50%), Wife (50%)
  sellers: BuyerSellerParty[]; // e.g. Seller A (60%), Seller B (40%)
}

export interface Form26qbAllocationItem {
  buyerName: string;
  buyerPan: string;
  sellerName: string;
  sellerPan: string;
  allocatedConsiderationAmount: number;
  tdsRatePercent: number; // 1.0%
  tdsAmountToDeduct: number;
  netPayoutToSeller: number;
}

export interface MultiPartyPropertyResult {
  isTdsApplicable: boolean;
  statutoryAggregateThreshold: number; // ₹50,00,000
  higherValuationBasis: number; // Max of Consideration or Stamp Duty Value
  totalTdsAcrossAllParties: number;
  totalForm26qbFilingsRequired: number; // buyers.length * sellers.length
  allocations: Form26qbAllocationItem[];
  complianceGuidance: string;
}

const SECTION_194IA_STATUTORY_THRESHOLD = 5000000; // ₹50 Lakhs

export function evaluateMultiPartySection194ia(
  input: MultiPartyPropertyInput
): MultiPartyPropertyResult {
  const {
    totalPropertyAgreedConsideration,
    totalStampDutyValue,
    buyers,
    sellers,
  } = input;

  // Finance Act 2019: Taxable basis is higher of Agreed Consideration or Stamp Duty Value
  const higherBasis = Math.max(
    totalPropertyAgreedConsideration,
    totalStampDutyValue
  );

  // Budget 2024 Amendment: Aggregate threshold check across the whole property!
  const exceedsThreshold = higherBasis >= SECTION_194IA_STATUTORY_THRESHOLD;

  if (!exceedsThreshold) {
    return {
      isTdsApplicable: false,
      statutoryAggregateThreshold: SECTION_194IA_STATUTORY_THRESHOLD,
      higherValuationBasis: higherBasis,
      totalTdsAcrossAllParties: 0,
      totalForm26qbFilingsRequired: 0,
      allocations: [],
      complianceGuidance: `Safe Harbor: Total property value of ₹${higherBasis.toLocaleString()} is below statutory ₹50 Lakhs threshold. No buyer required to deduct TDS.`,
    };
  }

  const allocations: Form26qbAllocationItem[] = [];
  let totalTds = 0;

  for (const buyer of buyers) {
    const buyerFraction = buyer.sharePercentage / 100;
    for (const seller of sellers) {
      const sellerFraction = seller.sharePercentage / 100;
      const pairShareFraction = buyerFraction * sellerFraction;
      const pairConsideration = Math.round(higherBasis * pairShareFraction);
      const pairTds = Math.round(pairConsideration * 0.01); // 1%
      totalTds += pairTds;

      allocations.push({
        buyerName: buyer.name,
        buyerPan: buyer.pan,
        sellerName: seller.name,
        sellerPan: seller.pan,
        allocatedConsiderationAmount: pairConsideration,
        tdsRatePercent: 1.0,
        tdsAmountToDeduct: pairTds,
        netPayoutToSeller: pairConsideration - pairTds,
      });
    }
  }

  const totalFilings = buyers.length * sellers.length;

  return {
    isTdsApplicable: true,
    statutoryAggregateThreshold: SECTION_194IA_STATUTORY_THRESHOLD,
    higherValuationBasis: higherBasis,
    totalTdsAcrossAllParties: totalTds,
    totalForm26qbFilingsRequired: totalFilings,
    allocations,
    complianceGuidance: `Finance (No. 2) Act 2024 Multi-Party Rule Enforced: Total property value (₹${higherBasis.toLocaleString()}) >= ₹50L cap. Even though individual buyers/sellers may fall below ₹50L, 1% TDS is legally mandatory. Exactly ${totalFilings} distinct Form 26QB filings required with separate challans.`,
  };
}

