/**
 * Feature 245: Section 194-IA TDS Exemption on Rural Agricultural Land Transfers
 * Reference: Section 194-IA Explanation, Section 2(14)(iii) of Income Tax Act 1961.
 */

export interface LandTransferInput {
  totalAgreedConsideration: number; // e.g. ₹1,20,00,000 (1.2 Cr)
  isAgriculturalLandInRevenueRecords: boolean;
  distanceFromNearestMunicipalityKm: number; // Aerial distance
  municipalityPopulationCount: number; // Local municipal body population
  hasValidSellerPan: boolean;
}

export interface LandTransferResult {
  isSection194iaTdsApplicable: boolean;
  landClassification: "RURAL_AGRICULTURAL_LAND" | "URBAN_AGRICULTURAL_LAND" | "NON_AGRICULTURAL_LAND";
  isStatutoryCapitalAsset: boolean; // Rural agri land is NOT a capital asset under Sec 2(14)
  statutoryTdsRatePercent: number; // 0% if rural agri; 1% or 20% if urban/non-agri
  totalTdsDeductibleAmount: number;
  netPayableToSeller: number;
  section2_14_iii_LimitKm: number;
  statutoryExemptionReason: string;
}

export function evaluateSection194iaLandTds(input: LandTransferInput): LandTransferResult {
  const {
    totalAgreedConsideration,
    isAgriculturalLandInRevenueRecords,
    distanceFromNearestMunicipalityKm,
    municipalityPopulationCount,
    hasValidSellerPan,
  } = input;

  if (!isAgriculturalLandInRevenueRecords) {
    const isApplicable = totalAgreedConsideration >= 5000000;
    const rate = !isApplicable ? 0 : hasValidSellerPan ? 1.0 : 20.0;
    const tds = isApplicable ? Math.round((totalAgreedConsideration * rate) / 100) : 0;

    return {
      isSection194iaTdsApplicable: isApplicable,
      landClassification: "NON_AGRICULTURAL_LAND",
      isStatutoryCapitalAsset: true,
      statutoryTdsRatePercent: rate,
      totalTdsDeductibleAmount: tds,
      netPayableToSeller: totalAgreedConsideration - tds,
      section2_14_iii_LimitKm: 0,
      statutoryExemptionReason: isApplicable
        ? `Non-agricultural land consideration meets ₹50 Lakhs statutory threshold. 1% TDS (₹${tds.toLocaleString()}) withheld under Section 194-IA.`
        : "Non-agricultural land consideration < ₹50 Lakhs threshold. No TDS under Section 194-IA.",
    };
  }

  // Agricultural land classification under Section 2(14)(iii)(b):
  // (i) within 2 km if municipality population > 10,000 but <= 1,00,000
  // (ii) within 6 km if municipality population > 1,00,000 but <= 10,00,000
  // (iii) within 8 km if municipality population > 10,00,000
  let municipalBufferKm = 0;
  if (municipalityPopulationCount > 1000000) {
    municipalBufferKm = 8.0;
  } else if (municipalityPopulationCount > 100000) {
    municipalBufferKm = 6.0;
  } else if (municipalityPopulationCount > 10000) {
    municipalBufferKm = 2.0;
  }

  // If distance is beyond the municipal buffer, it is RURAL agricultural land!
  const isRural = distanceFromNearestMunicipalityKm > municipalBufferKm;

  if (isRural) {
    return {
      isSection194iaTdsApplicable: false,
      landClassification: "RURAL_AGRICULTURAL_LAND",
      isStatutoryCapitalAsset: false, // Not a capital asset under Sec 2(14)(iii)
      statutoryTdsRatePercent: 0,
      totalTdsDeductibleAmount: 0,
      netPayableToSeller: totalAgreedConsideration,
      section2_14_iii_LimitKm: municipalBufferKm,
      statutoryExemptionReason: `STATUTORY 100% EXEMPTION: Under Explanation to Section 194-IA, agricultural land outside municipal limits (${distanceFromNearestMunicipalityKm} km > ${municipalBufferKm} km statutory buffer for pop ${municipalityPopulationCount.toLocaleString()}) is Rural Agricultural Land. It is EXCLUDED from 'immovable property' definition. Zero TDS applies regardless of deal size!`,
    };
  } else {
    const isApplicable = totalAgreedConsideration >= 5000000;
    const rate = !isApplicable ? 0 : hasValidSellerPan ? 1.0 : 20.0;
    const tds = isApplicable ? Math.round((totalAgreedConsideration * rate) / 100) : 0;

    return {
      isSection194iaTdsApplicable: isApplicable,
      landClassification: "URBAN_AGRICULTURAL_LAND",
      isStatutoryCapitalAsset: true,
      statutoryTdsRatePercent: rate,
      totalTdsDeductibleAmount: tds,
      netPayableToSeller: totalAgreedConsideration - tds,
      section2_14_iii_LimitKm: municipalBufferKm,
      statutoryExemptionReason: `Urban Agricultural Land: Situated within ${municipalBufferKm} km of municipality with population ${municipalityPopulationCount.toLocaleString()}. Qualifies as Capital Asset under Section 2(14)(iii). 1% TDS applies under Section 194-IA on ₹${totalAgreedConsideration.toLocaleString()} deal.`,
    };
  }
}

