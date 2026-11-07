/**
 * Feature 217: Section 194-IA Cost of Improvements & Incidental Charges TDS Aggregator
 * Reference: Section 194-IA Explanation (aa) inserted by Finance (No. 2) Act 2019.
 */

export interface PropertyIncidentalCostBreakdown {
  basePropertyAgreedCost: number; // Flat base value
  carParkingCharges: number;
  clubMembershipFee: number;
  electricityAndWaterFacilityFee: number;
  advanceMaintenanceCharges: number;
  otherIncidentalCharges: number;
  hasValidSellerPan: boolean;
}

export interface Section194iaIncidentalResult {
  isSection194iaApplicable: boolean;
  totalAggregatedConsideration: number;
  isThresholdCrossedViaIncidentalCharges: boolean; // Base was < 50L, but parking/club pushed it >= 50L!
  statutoryThreshold: number; // ₹50 Lakhs
  tdsRate: number; // 1% or 20%
  totalTdsDeductibleAmount: number;
  netPayableToBuilderOrSeller: number;
  complianceWarning: string;
}

const SECTION_194IA_THRESHOLD = 5000000;

export function calculateSection194iaIncidentalTds(
  input: PropertyIncidentalCostBreakdown
): Section194iaIncidentalResult {
  const {
    basePropertyAgreedCost,
    carParkingCharges,
    clubMembershipFee,
    electricityAndWaterFacilityFee,
    advanceMaintenanceCharges,
    otherIncidentalCharges,
    hasValidSellerPan,
  } = input;

  // Explanation (aa) to Section 194-IA: "consideration for transfer of any immovable property"
  // shall include all charges of the nature of club membership fee, car parking fee, electricity or water facility fee, maintenance fee, advance fee or any other charges of similar nature, which are incidental to transfer of the immovable property.
  const totalConsideration =
    basePropertyAgreedCost +
    carParkingCharges +
    clubMembershipFee +
    electricityAndWaterFacilityFee +
    advanceMaintenanceCharges +
    otherIncidentalCharges;

  const isApplicable = totalConsideration >= SECTION_194IA_THRESHOLD;
  const isPushedOverThreshold = basePropertyAgreedCost < SECTION_194IA_THRESHOLD && isApplicable;

  const tdsRate = !isApplicable ? 0 : hasValidSellerPan ? 1 : 20;
  const tdsAmount = isApplicable ? Math.round((totalConsideration * tdsRate) / 100) : 0;

  return {
    isSection194iaApplicable: isApplicable,
    totalAggregatedConsideration: totalConsideration,
    isThresholdCrossedViaIncidentalCharges: isPushedOverThreshold,
    statutoryThreshold: SECTION_194IA_THRESHOLD,
    tdsRate,
    totalTdsDeductibleAmount: tdsAmount,
    netPayableToBuilderOrSeller: totalConsideration - tdsAmount,
    complianceWarning: isPushedOverThreshold
      ? `EVASION DETECTED & CORRECTED: Base flat cost (₹${basePropertyAgreedCost.toLocaleString()}) was under ₹50L, but incidental parking, club, and electricity charges (₹${(totalConsideration - basePropertyAgreedCost).toLocaleString()}) push total consideration to ₹${totalConsideration.toLocaleString()} (>= ₹50L). 1% TDS applies on FULL aggregated amount under Explanation (aa)!`
      : isApplicable
      ? `Aggregated consideration of ₹${totalConsideration.toLocaleString()} meets ₹50L statutory threshold. 1% TDS (₹${tdsAmount.toLocaleString()}) withheld on all components.`
      : `Total consideration of ₹${totalConsideration.toLocaleString()} is within ₹50 Lakhs threshold. No Section 194-IA TDS applicable.`,
  };
}

