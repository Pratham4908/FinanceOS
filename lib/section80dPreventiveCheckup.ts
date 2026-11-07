/**
 * Feature 239: Section 80D Preventive Health Check-Up ₹5,000 Sub-Limit Engine
 * Reference: Section 80D(2) of Income Tax Act 1961.
 */

export interface Section80dPreventiveInput {
  selfFamilyInsurancePremiumNonCash: number;
  parentsInsurancePremiumNonCash: number;
  preventiveCheckupSelfFamilyAmount: number; // Cash or non-cash allowed
  preventiveCheckupParentsAmount: number; // Cash or non-cash allowed
  isSelfSeniorCitizen: boolean; // 60+ -> ₹50,000 ceiling instead of ₹25,000
  areParentsSeniorCitizens: boolean; // 60+ -> ₹50,000 ceiling instead of ₹25,000
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface Section80dPreventiveResult {
  isEligibleUnderRegime: boolean;
  statutoryPreventiveMaxCap: number; // ₹5,000 aggregate ceiling
  totalPreventiveExpensesClaimed: number;
  approvedPreventiveDeduction: number;
  unutilizedPreventiveAmount: number;
  selfFamilyTotalDeductionApproved: number;
  parentsTotalDeductionApproved: number;
  combinedTotalSection80dDeduction: number;
  overallSection80dLimitPossible: number; // Up to ₹1,00,000 if both seniors
  taxSavedEstimate: number;
  cashPaymentNotice: string;
  complianceGuidance: string;
}

const STATUTORY_PREVENTIVE_CAP = 5000; // ₹5,000 aggregate cap

export function calculateSection80dPreventiveCheckup(
  input: Section80dPreventiveInput
): Section80dPreventiveResult {
  const {
    selfFamilyInsurancePremiumNonCash,
    parentsInsurancePremiumNonCash,
    preventiveCheckupSelfFamilyAmount,
    preventiveCheckupParentsAmount,
    isSelfSeniorCitizen,
    areParentsSeniorCitizens,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  if (taxRegime === "NEW_TAX_REGIME") {
    return {
      isEligibleUnderRegime: false,
      statutoryPreventiveMaxCap: STATUTORY_PREVENTIVE_CAP,
      totalPreventiveExpensesClaimed: preventiveCheckupSelfFamilyAmount + preventiveCheckupParentsAmount,
      approvedPreventiveDeduction: 0,
      unutilizedPreventiveAmount: preventiveCheckupSelfFamilyAmount + preventiveCheckupParentsAmount,
      selfFamilyTotalDeductionApproved: 0,
      parentsTotalDeductionApproved: 0,
      combinedTotalSection80dDeduction: 0,
      overallSection80dLimitPossible: 0,
      taxSavedEstimate: 0,
      cashPaymentNotice: "Section 80D is unavailable under New Tax Regime (Section 115BAC).",
      complianceGuidance: "Switch to Old Tax Regime to claim Section 80D medical and preventive check-up deductions.",
    };
  }

  // Statutory overall ceilings
  const selfFamilyLimit = isSelfSeniorCitizen ? 50000 : 25000;
  const parentsLimit = areParentsSeniorCitizens ? 50000 : 25000;
  const overallLimitPossible = selfFamilyLimit + parentsLimit;

  // Preventive health check-up has a COMBINED ceiling of ₹5,000 across self, family, and parents
  const totalPreventiveRequested =
    preventiveCheckupSelfFamilyAmount + preventiveCheckupParentsAmount;
  const approvedPreventiveTotal = Math.min(
    totalPreventiveRequested,
    STATUTORY_PREVENTIVE_CAP
  );
  const unutilizedPreventive = Math.max(0, totalPreventiveRequested - approvedPreventiveTotal);

  // Allocate preventive deduction between self/family and parents
  const preventiveToSelf = Math.min(
    preventiveCheckupSelfFamilyAmount,
    approvedPreventiveTotal
  );
  const preventiveToParents = approvedPreventiveTotal - preventiveToSelf;

  // Total for Self/Family: Premium + Preventive, capped at selfFamilyLimit
  const selfGross = selfFamilyInsurancePremiumNonCash + preventiveToSelf;
  const selfApproved = Math.min(selfGross, selfFamilyLimit);

  // Total for Parents: Premium + Preventive, capped at parentsLimit
  const parentsGross = parentsInsurancePremiumNonCash + preventiveToParents;
  const parentsApproved = Math.min(parentsGross, parentsLimit);

  const combinedTotal = selfApproved + parentsApproved;
  const taxSaved = Math.round(combinedTotal * ((taxpayerSlabRatePercent * 1.04) / 100));

  return {
    isEligibleUnderRegime: true,
    statutoryPreventiveMaxCap: STATUTORY_PREVENTIVE_CAP,
    totalPreventiveExpensesClaimed: totalPreventiveRequested,
    approvedPreventiveDeduction: approvedPreventiveTotal,
    unutilizedPreventiveAmount: unutilizedPreventive,
    selfFamilyTotalDeductionApproved: selfApproved,
    parentsTotalDeductionApproved: parentsApproved,
    combinedTotalSection80dDeduction: combinedTotal,
    overallSection80dLimitPossible: overallLimitPossible,
    taxSavedEstimate: taxSaved,
    cashPaymentNotice:
      "Statutory Cash Exception Confirmed: Unlike insurance premiums which require banking channels, preventive check-up of ₹5,000 is legally valid even if paid in CASH under Section 80D(2B).",
    complianceGuidance: `Section 80D Optimization: ₹${approvedPreventiveTotal.toLocaleString()} preventive check-up approved (within ₹5,000 aggregate cap). Combined with non-cash premiums, total Section 80D deduction approved is ₹${combinedTotal.toLocaleString()} / ₹${overallLimitPossible.toLocaleString()} (Tax Saved: ₹${taxSaved.toLocaleString()}).`,
  };
}

