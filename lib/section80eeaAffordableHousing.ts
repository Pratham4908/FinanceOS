/**
 * Feature 235: Section 80EEA Affordable Housing Home Loan Interest Additional ₹1.5 Lakhs Deduction Shield
 * Reference: Section 80EEA, Section 24(b) & Section 80EE of Income Tax Act 1961.
 */

export interface Section80eeaInput {
  loanSanctionDateIso: string; // Must be between 2019-04-01 and 2022-03-31
  stampDutyValueOfProperty: number; // Max ₹45,00,000
  isFirstTimeHomebuyer: boolean; // Does not own any residential property on date of sanction
  isEligibleForSection80ee: boolean; // Cannot claim 80EEA if eligible for 80EE
  totalAnnualHomeLoanInterestPaid: number;
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface Section80eeaResult {
  isSection80eeaEligible: boolean;
  section24bDeductionClaimed: number; // First ₹2,00,000 under Section 24(b)
  section80eeaDeductionClaimed: number; // Additional up to ₹1,50,000 under Section 80EEA
  totalCombinedInterestDeduction: number; // Up to ₹3,50,000 stacked!
  unutilizedInterest: number;
  taxSavedEstimateCombined: number;
  statutoryConditionsCheck: {
    sanctionWindowValid: boolean;
    stampDutyValueValid: boolean;
    firstTimeBuyerValid: boolean;
    notClaiming80ee: boolean;
  };
  complianceGuidance: string;
}

const SECTION_24B_MAX_CAP = 200000; // ₹2 Lakhs
const SECTION_80EEA_MAX_CAP = 150000; // ₹1.5 Lakhs
const STAMP_DUTY_CEILING = 4500000; // ₹45 Lakhs
const SANCTION_START = new Date("2019-04-01").getTime();
const SANCTION_END = new Date("2022-03-31").getTime();

export function calculateSection80eeaHousingDeduction(
  input: Section80eeaInput
): Section80eeaResult {
  const {
    loanSanctionDateIso,
    stampDutyValueOfProperty,
    isFirstTimeHomebuyer,
    isEligibleForSection80ee,
    totalAnnualHomeLoanInterestPaid,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  const sanctionTime = new Date(loanSanctionDateIso).getTime();
  const isSanctionValid = sanctionTime >= SANCTION_START && sanctionTime <= SANCTION_END;
  const isStampDutyValid = stampDutyValueOfProperty <= STAMP_DUTY_CEILING;
  const isFirstTimeValid = isFirstTimeHomebuyer;
  const not80ee = !isEligibleForSection80ee;

  const isEligible =
    taxRegime === "OLD_TAX_REGIME" &&
    isSanctionValid &&
    isStampDutyValid &&
    isFirstTimeValid &&
    not80ee;

  // Stacking calculation:
  // Step 1: Claim first ₹2,00,000 under Section 24(b)
  const claimed24b = Math.min(totalAnnualHomeLoanInterestPaid, SECTION_24B_MAX_CAP);
  const remainingInterestAfter24b = Math.max(0, totalAnnualHomeLoanInterestPaid - claimed24b);

  // Step 2: Claim remaining interest up to ₹1,50,000 under Section 80EEA
  const claimed80eea = isEligible
    ? Math.min(remainingInterestAfter24b, SECTION_80EEA_MAX_CAP)
    : 0;

  const totalDeduction = claimed24b + claimed80eea;
  const unutilized = Math.max(0, totalAnnualHomeLoanInterestPaid - totalDeduction);
  const taxSaved = Math.round(totalDeduction * ((taxpayerSlabRatePercent * 1.04) / 100));

  let guidance = "";
  if (taxRegime === "NEW_TAX_REGIME") {
    guidance = "Under New Tax Regime (Section 115BAC), Section 80EEA and loss on self-occupied house under Section 24(b) are barred.";
  } else if (!isEligible) {
    if (!isSanctionValid) guidance = `Loan sanction date (${loanSanctionDateIso}) falls outside the statutory 1-Apr-2019 to 31-Mar-2022 window. Only standard Section 24(b) applies.`;
    else if (!isStampDutyValid) guidance = `Stamp duty value of ₹${stampDutyValueOfProperty.toLocaleString()} exceeds statutory ₹45 Lakh ceiling for affordable housing. 80EEA disallowed.`;
    else if (!isFirstTimeValid) guidance = "Taxpayer is not a first-time homebuyer (owned residential property on sanction date). 80EEA disallowed.";
    else guidance = "Taxpayer already claims deduction under legacy Section 80EE. Dual claim barred.";
  } else {
    guidance = `Full ₹3.5 Lakh Stacking Active: ₹${claimed24b.toLocaleString()} claimed under Section 24(b) + ₹${claimed80eea.toLocaleString()} extra under Section 80EEA. Total ₹${totalDeduction.toLocaleString()} interest shielded from tax!`;
  }

  return {
    isSection80eeaEligible: isEligible,
    section24bDeductionClaimed: claimed24b,
    section80eeaDeductionClaimed: claimed80eea,
    totalCombinedInterestDeduction: totalDeduction,
    unutilizedInterest: unutilized,
    taxSavedEstimateCombined: taxSaved,
    statutoryConditionsCheck: {
      sanctionWindowValid: isSanctionValid,
      stampDutyValueValid: isStampDutyValid,
      firstTimeBuyerValid: isFirstTimeValid,
      notClaiming80ee: not80ee,
    },
    complianceGuidance: guidance,
  };
}

