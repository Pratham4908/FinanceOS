export interface MedicalExpenditure80dInput {
  isSelfSeniorCitizen: boolean; // Age >= 60
  selfHealthInsurancePremiumPaidInr?: number; // e.g. ₹0 if uninsured
  selfDirectMedicalExpenditureInr?: number; // Doctor bills, meds, treatments
  areParentsSeniorCitizens: boolean; // Parents age >= 60
  parentsHealthInsurancePremiumPaidInr?: number;
  parentsDirectMedicalExpenditureInr?: number;
  preventiveHealthCheckupPaidInr?: number; // Sub-limit ₹5,000
  taxSlabRatePct?: number; // default 30%
}

export interface MedicalExpenditure80dReport {
  selfFamilyDeductionClaimedInr: number; // Max ₹25k (regular) or ₹50k (senior)
  parentsDeductionClaimedInr: number; // Max ₹25k (regular) or ₹50k (senior)
  preventiveCheckupClaimedInr: number; // Max ₹5,000 within self limit
  totalSection80dDeductionInr: number; // Max up to ₹1,00,000 (Senior self + Senior parents)
  annualTaxSavedInr: number;
  uninsuredMedicalExpenditureUtilizedInr: number;
  statutoryGuidance: string;
}

export const SEC_80D_REGULAR_LIMIT_INR = 25000;
export const SEC_80D_SENIOR_LIMIT_INR = 50000;
export const SEC_80D_PREVENTIVE_CHECKUP_CAP_INR = 5000;

/**
 * Calculates Section 80D medical expenditure deductions for uninsured senior citizens (up to ₹50,000)
 * alongside health insurance premiums and preventive health checkups (total up to ₹1,00,000).
 */
export function calculateMedicalExpenditure80d(input: MedicalExpenditure80dInput): MedicalExpenditure80dReport {
  const isSeniorSelf = input.isSelfSeniorCitizen;
  const isSeniorParents = input.areParentsSeniorCitizens;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const selfLimit = isSeniorSelf ? SEC_80D_SENIOR_LIMIT_INR : SEC_80D_REGULAR_LIMIT_INR;
  const parentsLimit = isSeniorParents ? SEC_80D_SENIOR_LIMIT_INR : SEC_80D_REGULAR_LIMIT_INR;

  const selfIns = Math.max(0, input.selfHealthInsurancePremiumPaidInr ?? 0);
  const selfExp = isSeniorSelf ? Math.max(0, input.selfDirectMedicalExpenditureInr ?? 0) : 0;
  const prevCheckup = Math.min(SEC_80D_PREVENTIVE_CHECKUP_CAP_INR, Math.max(0, input.preventiveHealthCheckupPaidInr ?? 0));

  // Self family claim
  const selfGross = selfIns + selfExp + prevCheckup;
  const selfClaim = Math.min(selfLimit, selfGross);

  // Parents claim
  const parentsIns = Math.max(0, input.parentsHealthInsurancePremiumPaidInr ?? 0);
  const parentsExp = isSeniorParents ? Math.max(0, input.parentsDirectMedicalExpenditureInr ?? 0) : 0;
  const parentsGross = parentsIns + parentsExp;
  const parentsClaim = Math.min(parentsLimit, parentsGross);

  const totalDeduction = selfClaim + parentsClaim;
  const taxSaved = Math.round(totalDeduction * slabRate);
  const totalMedicalExpUsed = Math.min(selfLimit, selfExp) + Math.min(parentsLimit, parentsExp);

  return {
    selfFamilyDeductionClaimedInr: selfClaim,
    parentsDeductionClaimedInr: parentsClaim,
    preventiveCheckupClaimedInr: prevCheckup,
    totalSection80dDeductionInr: totalDeduction,
    annualTaxSavedInr: taxSaved,
    uninsuredMedicalExpenditureUtilizedInr: totalMedicalExpUsed,
    statutoryGuidance: `Total Section 80D deduction: ₹${totalDeduction.toLocaleString('en-IN')} (Tax Saved: ₹${taxSaved.toLocaleString('en-IN')}). Claimed ₹${totalMedicalExpUsed.toLocaleString('en-IN')} under Senior Citizen direct medical expenditure exemption.`,
  };
}
