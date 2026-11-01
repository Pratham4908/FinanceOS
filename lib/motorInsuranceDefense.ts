export type VehicleCategory = 'PRIVATE_CAR_UNDER_1000CC' | 'PRIVATE_CAR_1000_TO_1500CC' | 'PRIVATE_CAR_ABOVE_1500CC' | 'TWO_WHEELER';

export interface MotorInsuranceInput {
  vehicleCategory: VehicleCategory;
  isFirstOffense?: boolean;
  hasCpaCoverSelected?: boolean; // ₹15 Lakh Compulsory Personal Accident
  hasThirdPartyPropertyDamageCover?: boolean;
}

export interface MotorInsuranceReport {
  vehicleCategory: VehicleCategory;
  irdaiAnnualTpPremiumInr: number;
  cpaCoverCostInr: number; // ₹330 for ₹15 Lakh cover
  totalComplianceCostInr: number;
  unlimitedBodilyInjuryProtection: string;
  thirdPartyPropertyDamageCoverInr: number; // ₹7,50,000
  section196FineAvoidedInr: number; // ₹2,000 or ₹4,000
  imprisonmentRiskAvoided: string; // "Up to 3 months imprisonment"
  complianceSummary: string;
}

export const TPPD_MAX_LIMIT_INR = 750000;
export const CPA_COVER_AMOUNT_INR = 1500000;
export const CPA_ANNUAL_PREMIUM_INR = 330;

/**
 * Models Motor Vehicles Act Section 146 & 196 Third-Party (TP) statutory insurance mandate,
 * fine defense (₹2,000 - ₹4,000), unlimited injury liability shield, and IRDAI tariffs.
 */
export function calculateMotorInsuranceDefense(input: MotorInsuranceInput): MotorInsuranceReport {
  const isFirst = input.isFirstOffense ?? true;
  const hasCpa = input.hasCpaCoverSelected ?? true;
  const fine = isFirst ? 2000 : 4000;

  // IRDAI Standard Third-Party Tariffs
  let tpPremium = 2094;
  if (input.vehicleCategory === 'PRIVATE_CAR_1000_TO_1500CC') tpPremium = 3416;
  else if (input.vehicleCategory === 'PRIVATE_CAR_ABOVE_1500CC') tpPremium = 7897;
  else if (input.vehicleCategory === 'TWO_WHEELER') tpPremium = 714;

  const cpaCost = hasCpa ? CPA_ANNUAL_PREMIUM_INR : 0;
  const totalCost = Math.round((tpPremium + cpaCost) * 1.18); // Including 18% GST

  return {
    vehicleCategory: input.vehicleCategory,
    irdaiAnnualTpPremiumInr: tpPremium,
    cpaCoverCostInr: cpaCost,
    totalComplianceCostInr: totalCost,
    unlimitedBodilyInjuryProtection: '100% UNLIMITED liability for third-party injury or accidental death awarded by MACT court.',
    thirdPartyPropertyDamageCoverInr: TPPD_MAX_LIMIT_INR,
    section196FineAvoidedInr: fine,
    imprisonmentRiskAvoided: 'Shields from up to 3 months imprisonment under Section 196 of Motor Vehicles Act.',
    complianceSummary: `Maintaining active TP insurance costs ₹${totalCost.toLocaleString('en-IN')}/yr (with ₹15L CPA cover) and shields against a ₹${fine.toLocaleString('en-IN')} police fine, vehicle seizure, and multi-crore unlimited MACT accident liability!`,
  };
}
