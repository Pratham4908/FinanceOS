/**
 * Feature 327: Section 194-O E-Commerce Operator TDS & Budget 2024 0.1% Rate Reduction Engine
 *
 * Statutory References:
 * - Section 194-O of the Income-tax Act, 1961 (inserted by Finance Act, 2020).
 * - Finance (No. 2) Act, 2024 Amendment: TDS rate reduced from 1% to 0.1% effective October 1, 2024.
 * - Section 206AA Proviso (Penal rate capped at 5% for Section 194-O when PAN missing).
 *
 * Key Statutory Rules:
 * 1. Scope: Any e-commerce operator facilitating sale of goods or provision of services of an
 *    e-commerce participant through its digital or electronic facility/platform.
 * 2. Rate of TDS:
 *    - Prior to 01.10.2024: 1.0%
 *    - Effective 01.10.2024 (Budget 2024): 0.1% (one-tenth of one percent).
 *    - Missing PAN: 5.0% under Section 206AA proviso.
 * 3. Individual/HUF Exemption (Section 194-O(2)):
 *    - Participant is an Individual or HUF.
 *    - Gross amount of sales/services during the FY <= ₹5,00,000.
 *    - Participant has furnished PAN or Aadhaar.
 * 4. Corporate/Firm Participants: No monetary threshold! TDS applies from Rupee 1.
 * 5. Overriding Effect (Section 194-O(3)): Transaction subjected to 194-O TDS is exempt from
 *    any other TDS provision (194C, 194J, 194H) and TCS under 206C(1H).
 */

export type ParticipantEntityType = 'INDIVIDUAL_OR_HUF' | 'PRIVATE_LIMITED_COMPANY' | 'PARTNERSHIP_FIRM_OR_LLP';

export interface Section194oInput {
  participantType: ParticipantEntityType;
  grossSalesFacilitated: number;
  priorSalesInSameFy: number;
  hasValidPanOrAadhaar: boolean;
  transactionDateIsOnOrAfterOct1_2024: boolean; // Budget 2024 rate cut (0.1% vs 1.0%)
}

export interface Section194oResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  grossSalesFacilitated: number;
  cumulativeSalesInFy: number;
  tdsRatePercent: number;
  tdsAmount: number;
  netPayoutToSeller: number;
  overridingExemptionNotice: string;
  notes: string[];
}

export const INDIVIDUAL_HUF_194O_THRESHOLD = 500000; // ₹5 Lakhs

export function calculateSection194oTds(input: Section194oInput): Section194oResult {
  const notes: string[] = [];
  const grossSales = Math.max(0, input.grossSalesFacilitated);
  const priorSales = Math.max(0, input.priorSalesInSameFy);
  const cumulativeSales = priorSales + grossSales;

  // Rule 1: Individual / HUF ₹5 Lakhs threshold exemption under Section 194-O(2)
  if (input.participantType === 'INDIVIDUAL_OR_HUF') {
    if (input.hasValidPanOrAadhaar && cumulativeSales <= INDIVIDUAL_HUF_194O_THRESHOLD) {
      return {
        isTdsApplicable: false,
        exemptionGround: `Individual/HUF gross FY sales (₹${cumulativeSales.toLocaleString('en-IN')}) do not exceed statutory ₹5,00,000 threshold with valid PAN/Aadhaar.`,
        grossSalesFacilitated: grossSales,
        cumulativeSalesInFy: cumulativeSales,
        tdsRatePercent: 0,
        tdsAmount: 0,
        netPayoutToSeller: grossSales,
        overridingExemptionNotice: 'Exempt from Section 194-O; other TDS provisions also disapplied.',
        notes: [
          `Section 194-O(2) exemption: Under-threshold Individual/HUF (₹${cumulativeSales.toLocaleString('en-IN')} <= ₹${INDIVIDUAL_HUF_194O_THRESHOLD.toLocaleString('en-IN')}).`,
        ],
      };
    }
  }

  // Rule 2: Determine statutory TDS rate
  let rate = 0.1; // Default post Budget 2024 (0.1%)
  if (!input.transactionDateIsOnOrAfterOct1_2024) {
    rate = 1.0; // Pre-Oct 2024: 1.0%
    notes.push('Pre-Budget 2024 era: 1.0% standard TDS rate applied.');
  } else {
    notes.push('Budget 2024 rationalization: Slashed 0.1% TDS rate applied (effective 1 Oct 2024).');
  }

  // Rule 3: Missing PAN penal rate under Section 206AA proviso (capped at 5%)
  if (!input.hasValidPanOrAadhaar) {
    rate = 5.0;
    notes.push('Section 206AA Proviso: Penal 5% TDS applied due to missing PAN/Aadhaar.');
  }

  // Deduct TDS on the current sale (or full cumulative if crossed threshold on this tx)
  const taxableBase =
    input.participantType === 'INDIVIDUAL_OR_HUF' && priorSales < INDIVIDUAL_HUF_194O_THRESHOLD
      ? cumulativeSales
      : grossSales;

  const tdsAmount = Math.round((taxableBase * rate) / 100);
  const netPayoutToSeller = grossSales - tdsAmount;

  return {
    isTdsApplicable: true,
    grossSalesFacilitated: grossSales,
    cumulativeSalesInFy: cumulativeSales,
    tdsRatePercent: rate,
    tdsAmount,
    netPayoutToSeller,
    overridingExemptionNotice:
      'Section 194-O(3) Overriding Proviso: Excluded from 194C/194J/194H and 206C(1H) TCS.',
    notes,
  };
}
