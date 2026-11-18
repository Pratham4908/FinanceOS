/**
 * Feature 337: Section 194R vs Section 194J vs Section 194C Multi-Tier Withholding Resolution Engine
 *
 * Statutory References:
 * - Section 194C (Work contracts / event management / advertising).
 * - Section 194J (Fees for Professional or Technical Services).
 * - Section 194R (Perquisites and benefits arising from business/profession).
 * - CBDT Circular No. 12/2022 dated 16.06.2022 (Guidelines on interplay of 194R with 194C/194J).
 *
 * Key Statutory Rules:
 * 1. Event Management Contracts (Circular 12/2022 Q&A 3):
 *    - Where an event manager is hired to organize an event/conference, the contract between the
 *      client and the event manager is a contract for work governed by Section 194C (1% or 2%).
 *    - Section 194R does NOT apply to the payment made to the event manager.
 * 2. Dealer / Customer Free Travel & Hospitality (Circular 12/2022 Q&A 7):
 *    - Leisure trips, family accommodation, or leisure day extensions provided to dealers are
 *      perquisites governed by Section 194R (10%).
 * 3. Professional Fees vs Out-of-Pocket Reimbursements (Circular 12/2022 Q&A 8):
 *    - If travel expenditure invoice is in the name of the consultant and reimbursed by client,
 *      it forms part of professional fees under Section 194J (10%).
 *    - If invoice is in client's name and consultant acts as a pure agent, no TDS applies.
 * 4. Celebrity Brand Ambassador:
 *    - Endorsement fees fall under Section 194J (10%).
 *    - Free gifts, jewellery, or retained luxury samples fall under Section 194R (10%).
 */

export type TransactionContext =
  | 'EVENT_MANAGEMENT_COMPOSITE_CONTRACT'
  | 'DEALER_INCENTIVE_LEISURE_TRIP'
  | 'CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME'
  | 'CONSULTANT_PURE_AGENT_CLIENT_NAME'
  | 'CELEBRITY_PROFESSIONAL_ENDORSEMENT'
  | 'CELEBRITY_LUXURY_GIFT_RETAINED';

export interface WithholdingResolutionInput {
  context: TransactionContext;
  grossAmount: number;
  payeeType: 'INDIVIDUAL_OR_HUF' | 'COMPANY_OR_FIRM';
  hasValidPan: boolean;
}

export interface WithholdingResolutionResult {
  governingSection: '194C' | '194J' | '194R' | 'EXEMPT_PURE_AGENT';
  statutoryTdsRatePercent: number;
  tdsAmount: number;
  netPayout: number;
  natureOfPayment: string;
  reportingCodeForm26Q: string;
  notes: string[];
}

export function resolveMultiTierWithholding(
  input: WithholdingResolutionInput,
): WithholdingResolutionResult {
  const notes: string[] = [];
  const gross = Math.max(0, input.grossAmount);

  switch (input.context) {
    case 'EVENT_MANAGEMENT_COMPOSITE_CONTRACT': {
      // Governed by Section 194C (Work contract)
      const rate = !input.hasValidPan ? 20 : input.payeeType === 'INDIVIDUAL_OR_HUF' ? 1 : 2;
      const tds = Math.round((gross * rate) / 100);
      notes.push(
        'CBDT Circular 12/2022 Q&A 3: Composite event management is a contract for work under Section 194C.',
      );
      notes.push('Section 194R is NOT applicable to the event management service agency.');
      return {
        governingSection: '194C',
        statutoryTdsRatePercent: rate,
        tdsAmount: tds,
        netPayout: gross - tds,
        natureOfPayment: 'Payment to Contractors (Event Management / Logistics)',
        reportingCodeForm26Q: '94C',
        notes,
      };
    }

    case 'DEALER_INCENTIVE_LEISURE_TRIP': {
      // Governed by Section 194R (10%)
      const rate = input.hasValidPan ? 10 : 20;
      const tds = Math.round((gross * rate) / 100);
      notes.push(
        'CBDT Circular 12/2022 Q&A 7: Dealer incentive leisure trip is a taxable business perquisite under Section 194R.',
      );
      notes.push('Deductor must ensure tax is deposited before booking / releasing tickets.');
      return {
        governingSection: '194R',
        statutoryTdsRatePercent: rate,
        tdsAmount: tds,
        netPayout: gross - tds,
        natureOfPayment: 'Benefit or Perquisite Arising from Business / Profession',
        reportingCodeForm26Q: '94R',
        notes,
      };
    }

    case 'CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME': {
      // Invoice in consultant name -> Section 194J
      const rate = input.hasValidPan ? 10 : 20;
      const tds = Math.round((gross * rate) / 100);
      notes.push(
        'CBDT Circular 12/2022 Q&A 8: Travel bill in consultant name is treated as part of professional fees under Section 194J.',
      );
      return {
        governingSection: '194J',
        statutoryTdsRatePercent: rate,
        tdsAmount: tds,
        netPayout: gross - tds,
        natureOfPayment: 'Fees for Professional Services (Inclusive of Travel Reimbursements)',
        reportingCodeForm26Q: '94J',
        notes,
      };
    }

    case 'CONSULTANT_PURE_AGENT_CLIENT_NAME': {
      // Pure agent reimbursement with client name invoice -> Exempt
      notes.push(
        'Pure Agent Rule: Invoices issued directly in the name of the client. Reimbursement is not subject to TDS.',
      );
      return {
        governingSection: 'EXEMPT_PURE_AGENT',
        statutoryTdsRatePercent: 0,
        tdsAmount: 0,
        netPayout: gross,
        natureOfPayment: 'Pure Agent Out-of-Pocket Reimbursement',
        reportingCodeForm26Q: 'N/A',
        notes,
      };
    }

    case 'CELEBRITY_PROFESSIONAL_ENDORSEMENT': {
      // Governed by Section 194J (10%)
      const rate = input.hasValidPan ? 10 : 20;
      const tds = Math.round((gross * rate) / 100);
      notes.push(
        'Professional brand endorsement fee is subject to 10% TDS under Section 194J.',
      );
      return {
        governingSection: '194J',
        statutoryTdsRatePercent: rate,
        tdsAmount: tds,
        netPayout: gross - tds,
        natureOfPayment: 'Fees for Professional Services (Celebrity Brand Endorsement)',
        reportingCodeForm26Q: '94J',
        notes,
      };
    }

    case 'CELEBRITY_LUXURY_GIFT_RETAINED': {
      // Governed by Section 194R (10%)
      const rate = input.hasValidPan ? 10 : 20;
      const tds = Math.round((gross * rate) / 100);
      notes.push(
        'Free luxury merchandise / vehicle retained by brand ambassador is a perquisite under Section 194R.',
      );
      notes.push('Requires advance tax ITNS 280 challan if gifted wholly in kind.');
      return {
        governingSection: '194R',
        statutoryTdsRatePercent: rate,
        tdsAmount: tds,
        netPayout: gross - tds,
        natureOfPayment: 'Business Benefit in Kind (Retained Luxury Merchandise)',
        reportingCodeForm26Q: '94R',
        notes,
      };
    }
  }
}
