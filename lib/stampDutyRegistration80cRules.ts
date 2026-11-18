/**
 * Feature 356: Section 80C Stamp Duty & Registration Charges Home Acquisition Deduction Engine
 *
 * Statutory References:
 * - Section 80C(2)(xviii)(c) of the Income-tax Act, 1961.
 * - Section 80C(5) (5-Year Lock-in & Revocation Clawback).
 * - Section 80CCE (Aggregate ₹1,50,000 Annual Ceiling).
 *
 * Key Statutory Rules:
 * 1. Scope:
 *    - Stamp duty, registration fees, and other transfer charges directly paid for the purpose of
 *      acquisition of a residential house property.
 *    - Commercial properties or vacant plots of land are strictly ineligible.
 * 2. Payment Year Mandate:
 *    - Deduction can be claimed ONLY in the financial year in which the actual expenditure is incurred.
 * 3. Co-Ownership Sharing:
 *    - In joint property ownership, co-owners who pay stamp duty can claim the deduction in proportion
 *      to their ownership share, each enjoying an independent ₹1,50,000 Section 80C ceiling.
 * 4. 5-Year Lock-In & Mandatory Clawback (Section 80C(5)):
 *    - Assessee cannot transfer or sell the residential house within 5 years from the end of the FY
 *      in which possession was obtained.
 *    - If sold within 5 years, the entire deduction claimed in earlier years is deemed to be taxable
 *      income under "Income from Other Sources" in the year of transfer!
 */

export interface StampDuty80cInput {
  isResidentialHouseProperty: boolean;
  stampDutyAmountPaid: number;
  registrationFeesPaid: number;
  otherTransferTaxesPaid: number;
  existingOther80cInvestments: number; // PPF, EPF, ELSS (Capped at ₹1.5L)
  ownershipSharePercentage: number; // e.g. 100% or 50%
  yearsElapsedSincePossession: number; // 0 to 10
  isPropertySoldOrTransferredWithin5Years: boolean;
  marginalTaxBracketPercent: number; // e.g. 30%
}

export interface StampDuty80cResult {
  isEligibleForDeduction: boolean;
  disqualificationReason?: string;
  totalAcquisitionChargesPaid: number;
  coOwnerProportionalCharges: number;
  available80cHeadroom: number;
  approvedSection80cDeduction: number;
  immediateTaxSaved: number;
  isClawbackTriggered: boolean;
  deemedIncomeInYearOfBreach: number;
  notes: string[];
}

export const SECTION_80CCE_CAP = 150000; // ₹1,50,000

export function calculateStampDutySection80c(input: StampDuty80cInput): StampDuty80cResult {
  const notes: string[] = [];
  const taxRate = (input.marginalTaxBracketPercent || 30) / 100;
  const totalPaid =
    Math.max(0, input.stampDutyAmountPaid) +
    Math.max(0, input.registrationFeesPaid) +
    Math.max(0, input.otherTransferTaxesPaid);

  const sharePct = Math.min(100, Math.max(1, input.ownershipSharePercentage)) / 100;
  const ownerShareAmount = totalPaid * sharePct;
  const other80c = Math.max(0, input.existingOther80cInvestments);
  const available80cHeadroom = Math.max(0, SECTION_80CCE_CAP - other80c);

  // Rule 1: Residential property requirement
  if (!input.isResidentialHouseProperty) {
    return {
      isEligibleForDeduction: false,
      disqualificationReason:
        'Section 80C(2)(xviii) applies strictly to residential house property. Commercial spaces and vacant plots are statutorily barred.',
      totalAcquisitionChargesPaid: totalPaid,
      coOwnerProportionalCharges: 0,
      available80cHeadroom,
      approvedSection80cDeduction: 0,
      immediateTaxSaved: 0,
      isClawbackTriggered: false,
      deemedIncomeInYearOfBreach: 0,
      notes: ['Ineligible asset: Non-residential property.'],
    };
  }

  // Calculate approved deduction
  const approvedDeduction = Math.min(ownerShareAmount, available80cHeadroom);
  const taxSaved = approvedDeduction * taxRate;

  // Rule 2: 5-Year Lock-In & Clawback
  let isClawback = false;
  let deemedIncome = 0;
  if (input.isPropertySoldOrTransferredWithin5Years && input.yearsElapsedSincePossession < 5) {
    isClawback = true;
    deemedIncome = approvedDeduction;
    notes.push(
      'ALERT: Property transferred within 5 years of possession! Under Section 80C(5), the deduction of ₹' +
        approvedDeduction.toLocaleString('en-IN') +
        ' claimed earlier is REVOKED and deemed to be taxable income in the year of sale.',
    );
  } else {
    notes.push(
      `Approved Section 80C Deduction: ₹${Math.round(approvedDeduction).toLocaleString('en-IN')} (capped by ₹1.5L aggregate 80CCE ceiling).`,
    );
    notes.push('5-year holding lock-in active under Section 80C(5).');
  }

  return {
    isEligibleForDeduction: true,
    totalAcquisitionChargesPaid: totalPaid,
    coOwnerProportionalCharges: Math.round(ownerShareAmount),
    available80cHeadroom,
    approvedSection80cDeduction: Math.round(approvedDeduction),
    immediateTaxSaved: Math.round(taxSaved),
    isClawbackTriggered: isClawback,
    deemedIncomeInYearOfBreach: Math.round(deemedIncome),
    notes,
  };
}
