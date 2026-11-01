/**
 * Feature 215: Section 194-IA Joint Buyers / Joint Sellers Proportional Allocation Sentinel
 * Reference: Section 194-IA (amended by Finance Act), Delhi High Court in Manju Gupta vs CIT, CBDT Circulars.
 */

export interface PropertyBuyer {
  buyerName: string;
  pan: string;
  sharePercentage: number; // e.g. 50%
}

export interface PropertySeller {
  sellerName: string;
  pan: string;
  sharePercentage: number; // e.g. 50%
}

export interface Section194iaJointPartiesInput {
  totalAgreedPropertyConsideration: number; // Stamp duty value or sales agreement, whichever is higher
  buyers: PropertyBuyer[];
  sellers: PropertySeller[];
}

export interface Form26qbChallanRequirement {
  buyerName: string;
  buyerPan: string;
  sellerName: string;
  sellerPan: string;
  proportionalDealValue: number;
  tdsRate: number; // 1% or 20% if seller lacks PAN
  tdsAmount: number;
}

export interface Section194iaJointPartiesResult {
  isSection194iaApplicable: boolean; // Based on AGGREGATE property consideration >= ₹50L
  statutoryThreshold: number; // ₹50,00,000
  totalAggregateTds: number;
  totalChallansRequiredCount: number; // Buyers.length * Sellers.length separate Form 26QB challans!
  challanBreakdown: Form26qbChallanRequirement[];
  legalJudicialSettlementSummary: string;
}

const SECTION_194IA_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection194iaJointAllocations(
  input: Section194iaJointPartiesInput
): Section194iaJointPartiesResult {
  const { totalAgreedPropertyConsideration, buyers, sellers } = input;

  // Crucial Law & Delhi High Court Precedent:
  // The ₹50,00,000 threshold applies to the TOTAL aggregate consideration of the property transaction,
  // NOT each co-buyer's individual share! (e.g. If property is ₹80L with 2 buyers paying ₹40L each,
  // both buyers are legally required to deduct TDS on their respective ₹40L shares).
  const isApplicable = totalAgreedPropertyConsideration >= SECTION_194IA_THRESHOLD;

  const challanBreakdown: Form26qbChallanRequirement[] = [];
  let totalTds = 0;

  if (isApplicable) {
    for (const b of buyers) {
      for (const s of sellers) {
        // Proportion = (Buyer share % / 100) * (Seller share % / 100) * Total Price
        const propShareRatio = (b.sharePercentage / 100) * (s.sharePercentage / 100);
        const proportionalValue = Math.round(totalAgreedPropertyConsideration * propShareRatio);
        const hasSellerPan = s.pan && s.pan.trim().length === 10;
        const rate = hasSellerPan ? 1 : 20; // 20% penal rate if seller has no PAN
        const tds = Math.round((proportionalValue * rate) / 100);

        totalTds += tds;
        challanBreakdown.push({
          buyerName: b.buyerName,
          buyerPan: b.pan,
          sellerName: s.sellerName,
          sellerPan: s.pan,
          proportionalDealValue: proportionalValue,
          tdsRate: rate,
          tdsAmount: tds,
        });
      }
    }
  }

  return {
    isSection194iaApplicable: isApplicable,
    statutoryThreshold: SECTION_194IA_THRESHOLD,
    totalAggregateTds: totalTds,
    totalChallansRequiredCount: challanBreakdown.length,
    challanBreakdown,
    legalJudicialSettlementSummary: isApplicable
      ? `Total deal value (₹${totalAgreedPropertyConsideration.toLocaleString()}) >= ₹50L threshold. Law mandates ${challanBreakdown.length} separate Form 26QB challan-cum-statements across all buyer-seller combinations.`
      : `Total property value (₹${totalAgreedPropertyConsideration.toLocaleString()}) is below ₹50 Lakhs threshold. No Section 194-IA TDS required.`,
  };
}
