export interface HomeLoanTaxProfile {
  annualInterestPaidInr: number; // e.g. ₹3,20,000
  propertyStampDutyValueInr: number; // e.g. ₹42,00,000 (must be <= ₹45L for 80EEA)
  isFirstTimeHomeBuyer: boolean; // must not own any house on sanction date
  carpetAreaSquareMeters?: number; // <= 60 sqm in metros, 90 sqm elsewhere
  loanSanctionYear: number; // between 2019 and 2022
  taxSlabRatePct?: number; // e.g. 30% slab (+ 4% cess = 31.2%)
}

export interface Section80eeaReport {
  isEligible80eea: boolean;
  section24bInterestDeductionInr: number; // capped at ₹2,00,000
  section80eeaInterestDeductionInr: number; // capped at ₹1,50,000
  totalHomeLoanInterestDeductionInr: number; // up to ₹3,50,000
  ineligibleReason?: string;
  annualTaxSavedInr: number;
}

export const SECTION_24B_MAX_LIMIT = 200000;
export const SECTION_80EEA_MAX_LIMIT = 150000;
export const SECTION_80EEA_PROPERTY_VALUE_CAP = 4500000; // ₹45 Lakhs

/**
 * Calculates Section 80EEA First-Time Home Buyer Affordable Housing Tax Shield.
 */
export function calculateSection80eeaDeduction(profile: HomeLoanTaxProfile): Section80eeaReport {
  const interest = Math.max(0, profile.annualInterestPaidInr);
  const stampValue = Math.max(0, profile.propertyStampDutyValueInr);
  const slabRate = (profile.taxSlabRatePct ?? 30) / 100 * 1.04; // including 4% cess

  // Check 80EEA Eligibility Criteria:
  // 1. First time buyer
  // 2. Stamp value <= 45 Lakhs
  // 3. Sanctioned between April 1, 2019 and March 31, 2022
  let isEligible = true;
  let reason: string | undefined = undefined;

  if (!profile.isFirstTimeHomeBuyer) {
    isEligible = false;
    reason = "Ineligible: Applicant must not own any other residential house property on loan sanction date.";
  } else if (stampValue > SECTION_80EEA_PROPERTY_VALUE_CAP) {
    isEligible = false;
    reason = "Ineligible: Stamp duty value of property exceeds ₹45 Lakhs affordable housing cap.";
  } else if (profile.loanSanctionYear < 2019 || profile.loanSanctionYear > 2022) {
    isEligible = false;
    reason = "Ineligible: Loan must be sanctioned between 1 April 2019 and 31 March 2022.";
  }

  // 1. Claim under Section 24(b) first (up to ₹2,00,000)
  const sec24bClaim = Math.min(SECTION_24B_MAX_LIMIT, interest);
  const remainingInterest = interest - sec24bClaim;

  // 2. Claim overflow under Section 80EEA (up to ₹1,50,000)
  const sec80eeaClaim = isEligible ? Math.min(SECTION_80EEA_MAX_LIMIT, remainingInterest) : 0;

  const totalDeduction = sec24bClaim + sec80eeaClaim;
  const taxSaved = Math.round(totalDeduction * slabRate);

  return {
    isEligible80eea: isEligible,
    section24bInterestDeductionInr: sec24bClaim,
    section80eeaInterestDeductionInr: sec80eeaClaim,
    totalHomeLoanInterestDeductionInr: totalDeduction,
    ineligibleReason: reason,
    annualTaxSavedInr: taxSaved,
  };
}

