/**
 * Feature 359: Section 54H Extension of Reinvestment Time-Limit in Compulsory Acquisition Sentinel
 *
 * Statutory References:
 * - Section 54H of the Income-tax Act, 1961.
 * - Sections 54, 54B, 54D, 54EC, and 54F (Reinvestment Capital Gains Exemptions).
 * - Right to Fair Compensation and Transparency in Land Acquisition, Rehabilitation and Resettlement Act, 2013.
 *
 * Key Statutory Rules:
 * 1. Scope: Transfer of capital assets by way of compulsory acquisition under any law.
 * 2. Statutory Relief against Delayed Compensation:
 *    - Where the transfer is by way of compulsory acquisition, the statutory period for:
 *      (a) Purchasing / constructing a new residential property (Section 54, 54F),
 *      (b) Purchasing agricultural land (Section 54B),
 *      (c) Purchasing industrial land / building (Section 54D), or
 *      (d) Subscribing to specified capital gains bonds (Section 54EC - 6 months window),
 *      SHALL BE RECKONED FROM THE DATE OF RECEIPT OF COMPENSATION, and not from the date of transfer!
 * 3. Tranche / Installment Receipts:
 *    - Where compensation is received in parts/tranches across financial years, the reinvestment clock
 *      resets from the date of receipt of each respective tranche.
 * 4. Zero Tax Penalty:
 *    - Protects landowners from losing capital gains exemptions due to bureaucratic delays in government disbursement.
 */

export type ReinvestmentSectionTarget =
  | 'SECTION_54EC_BONDS_6_MONTHS'
  | 'SECTION_54_HOUSE_PURCHASE_2_YEARS'
  | 'SECTION_54_HOUSE_CONSTRUCTION_3_YEARS'
  | 'SECTION_54B_AGRI_LAND_2_YEARS'
  | 'SECTION_54D_INDUSTRIAL_3_YEARS'
  | 'SECTION_54F_HOUSE_PURCHASE_2_YEARS';

export interface Section54hInput {
  isCompulsoryAcquisitionByGovernment: boolean;
  compensationAmountReceived: number;
  longTermCapitalGain: number;
  dateOfAcquisitionTransferYearsAgo: number; // e.g. 3 years ago
  monthsElapsedSinceReceiptOfCompensation: number; // Running clock from receipt
  reinvestmentTarget: ReinvestmentSectionTarget;
  actualAmountReinvested: number;
}

export interface Section54hResult {
  isSection54hApplicable: boolean;
  disqualificationReason?: string;
  statutoryWindowReckonedFrom: 'DATE_OF_COMPENSATION_RECEIPT' | 'DATE_OF_TRANSFER';
  permissibleReinvestmentMonths: number; // 6, 24, or 36 months
  isReinvestmentWithinSection54hWindow: boolean;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  exemptionStatusMessage: string;
  notes: string[];
}

export function calculateSection54hCompensationExtension(
  input: Section54hInput,
): Section54hResult {
  const notes: string[] = [];
  const comp = Math.max(0, input.compensationAmountReceived);
  const ltcg = Math.max(0, input.longTermCapitalGain);
  const reinvested = Math.max(0, input.actualAmountReinvested);

  // Rule 1: Must be compulsory acquisition
  if (!input.isCompulsoryAcquisitionByGovernment) {
    return {
      isSection54hApplicable: false,
      disqualificationReason:
        'Section 54H applies strictly to compulsory acquisitions under law. Voluntary sales cannot claim receipt-date extension.',
      statutoryWindowReckonedFrom: 'DATE_OF_TRANSFER',
      permissibleReinvestmentMonths: 6,
      isReinvestmentWithinSection54hWindow: false,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      exemptionStatusMessage: 'INELIGIBLE: Voluntary transfer clock runs from date of transfer.',
      notes: ['Voluntary sale outside Section 54H scope.'],
    };
  }

  // Determine permissible months based on reinvestment section target
  let maxMonths = 6;
  switch (input.reinvestmentTarget) {
    case 'SECTION_54EC_BONDS_6_MONTHS':
      maxMonths = 6;
      break;
    case 'SECTION_54_HOUSE_PURCHASE_2_YEARS':
    case 'SECTION_54B_AGRI_LAND_2_YEARS':
    case 'SECTION_54F_HOUSE_PURCHASE_2_YEARS':
      maxMonths = 24;
      break;
    case 'SECTION_54_HOUSE_CONSTRUCTION_3_YEARS':
    case 'SECTION_54D_INDUSTRIAL_3_YEARS':
      maxMonths = 36;
      break;
  }

  const isWithinWindow = input.monthsElapsedSinceReceiptOfCompensation <= maxMonths;

  let exemptGain = 0;
  let statusMsg = '';

  if (isWithinWindow) {
    exemptGain = Math.min(reinvested, ltcg);
    statusMsg = `TIMELY REINVESTMENT: Reinvestment executed within ${input.monthsElapsedSinceReceiptOfCompensation} months from receipt of compensation (Statutory limit: ${maxMonths} months).`;
    notes.push(
      `Section 54H Active: Statutory clock reset to Date of Receipt. ${maxMonths} months window granted.`,
    );
    notes.push(
      `Acquisition occurred ${input.dateOfAcquisitionTransferYearsAgo} years ago, but exemption is preserved by Section 54H!`,
    );
  } else {
    exemptGain = 0;
    statusMsg = `EXPIRED: ${input.monthsElapsedSinceReceiptOfCompensation} months elapsed since receipt, exceeding statutory limit of ${maxMonths} months.`;
    notes.push(
      `Failed Section 54H extended deadline: Elapsed ${input.monthsElapsedSinceReceiptOfCompensation} months > ${maxMonths} months.`,
    );
  }

  const taxableGain = Math.max(0, ltcg - exemptGain);

  return {
    isSection54hApplicable: true,
    statutoryWindowReckonedFrom: 'DATE_OF_COMPENSATION_RECEIPT',
    permissibleReinvestmentMonths: maxMonths,
    isReinvestmentWithinSection54hWindow: isWithinWindow,
    exemptCapitalGain: exemptGain,
    taxableCapitalGain: taxableGain,
    exemptionStatusMessage: statusMsg,
    notes,
  };
}
