/**
 * Feature 280: Section 80EE First-Time Home Buyer Loan Interest Additional ₹50,000 Deduction Sentinel
 * Reference: Section 80EE of Income Tax Act 1961 (Sanctions between FY 2016-17).
 */

export interface Section80eeInput {
  loanSanctionDate: string; // Must be between 2016-04-01 and 2017-03-31
  loanAmountSanctioned: number; // Must be <= ₹35,00,000
  propertyValueOfResidentialHouse: number; // Must be <= ₹50,00,000
  ownedAnyHouseOnSanctionDate: boolean; // Must be false (first-time buyer)
  annualInterestPaidInFy: number; // e.g. ₹2,40,000
  claimedUnderSection24bAlready: number; // Max ₹2,00,000 under Sec 24(b)
  taxRegime: 'OLD_TAX_REGIME' | 'NEW_TAX_REGIME'; // Old Regime only
  taxpayerSlabRatePercent?: number; // e.g. 30%
}

export interface Section80eeResult {
  isEligibleUnderSection80ee: boolean;
  statutoryMaxDeductionLimit: number; // ₹50,000
  unabsorbedInterestEligibleFor80ee: number;
  approvedSection80eeDeduction: number;
  taxSavedEstimate: number;
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

const SECTION_80EE_MAX_CAP = 50000; // ₹50,000
const MAX_LOAN_AMOUNT = 3500000; // ₹35 Lakhs
const MAX_PROPERTY_VALUE = 5000000; // ₹50 Lakhs

export function calculateSection80eeDeduction(input: Section80eeInput): Section80eeResult {
  const {
    loanSanctionDate,
    loanAmountSanctioned,
    propertyValueOfResidentialHouse,
    ownedAnyHouseOnSanctionDate,
    annualInterestPaidInFy,
    claimedUnderSection24bAlready,
    taxRegime,
    taxpayerSlabRatePercent = 30,
  } = input;

  if (taxRegime === 'NEW_TAX_REGIME') {
    return {
      isEligibleUnderSection80ee: false,
      statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
      unabsorbedInterestEligibleFor80ee: 0,
      approvedSection80eeDeduction: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Section 80EE deduction is not available under the New Tax Regime (Section 115BAC).',
      complianceGuidance:
        'Claim Section 80EE in Old Tax Regime to avail additional ₹50,000 interest deduction.',
    };
  }

  // Check sanction window: 2016-04-01 to 2017-03-31
  const sanctionTime = new Date(loanSanctionDate).getTime();
  const windowStart = new Date('2016-04-01').getTime();
  const windowEnd = new Date('2017-03-31').getTime();
  const isSanctionedInWindow = sanctionTime >= windowStart && sanctionTime <= windowEnd;

  if (!isSanctionedInWindow) {
    return {
      isEligibleUnderSection80ee: false,
      statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
      unabsorbedInterestEligibleFor80ee: 0,
      approvedSection80eeDeduction: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Loan sanction date falls outside the statutory window (April 1, 2016 to March 31, 2017). For later loans, check Section 80EEA.',
      complianceGuidance:
        'Check Section 80EEA if loan was sanctioned between April 1, 2019 and March 31, 2022.',
    };
  }

  if (loanAmountSanctioned > MAX_LOAN_AMOUNT) {
    return {
      isEligibleUnderSection80ee: false,
      statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
      unabsorbedInterestEligibleFor80ee: 0,
      approvedSection80eeDeduction: 0,
      taxSavedEstimate: 0,
      ineligibilityReason: `Loan amount sanctioned (₹${loanAmountSanctioned.toLocaleString()}) exceeds the statutory limit of ₹${MAX_LOAN_AMOUNT.toLocaleString()}.`,
      complianceGuidance: 'Section 80EE requires loan amount <= ₹35 Lakhs.',
    };
  }

  if (propertyValueOfResidentialHouse > MAX_PROPERTY_VALUE) {
    return {
      isEligibleUnderSection80ee: false,
      statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
      unabsorbedInterestEligibleFor80ee: 0,
      approvedSection80eeDeduction: 0,
      taxSavedEstimate: 0,
      ineligibilityReason: `Property value (₹${propertyValueOfResidentialHouse.toLocaleString()}) exceeds statutory cap of ₹${MAX_PROPERTY_VALUE.toLocaleString()}.`,
      complianceGuidance: 'Section 80EE requires property valuation <= ₹50 Lakhs.',
    };
  }

  if (ownedAnyHouseOnSanctionDate) {
    return {
      isEligibleUnderSection80ee: false,
      statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
      unabsorbedInterestEligibleFor80ee: 0,
      approvedSection80eeDeduction: 0,
      taxSavedEstimate: 0,
      ineligibilityReason:
        'Assessee owned a residential house on the date of loan sanction. Section 80EE is strictly for first-time home buyers.',
      complianceGuidance: 'First-time home buyer condition breached.',
    };
  }

  // Calculate unabsorbed interest above Section 24(b) claim
  const unabsorbedInterest = Math.max(0, annualInterestPaidInFy - claimedUnderSection24bAlready);
  const approvedDeduction = Math.min(unabsorbedInterest, SECTION_80EE_MAX_CAP);
  const taxSaved = Math.round((approvedDeduction * taxpayerSlabRatePercent * 1.04) / 100);

  return {
    isEligibleUnderSection80ee: true,
    statutoryMaxDeductionLimit: SECTION_80EE_MAX_CAP,
    unabsorbedInterestEligibleFor80ee: unabsorbedInterest,
    approvedSection80eeDeduction: approvedDeduction,
    taxSavedEstimate: taxSaved,
    ineligibilityReason: null,
    complianceGuidance: `Section 80EE Approved: ₹${approvedDeduction.toLocaleString()} additional interest deducted over Section 24(b) ₹2 Lakhs ceiling. Estimated tax savings: ₹${taxSaved.toLocaleString()}. Allowed till loan is fully repaid.`,
  };
}

