/**
 * Feature 323: Section 194N Cash Withdrawal TDS Sentinel (₹20 Lakhs vs ₹1 Crore vs ₹3 Crore Hierarchy)
 *
 * Statutory References:
 * - Section 194N of the Income-tax Act, 1961 (inserted by Finance (No. 2) Act, 2019; amended by Finance Act, 2020 & 2023).
 * - CBDT Notification No. 70/2019 & Circular No. 14/2020.
 *
 * Key Statutory Rules:
 * 1. Payers: Banking company, co-operative bank/society, or post office.
 * 2. Regular Tax Filer (Filed ITR for any of the last 3 preceding assessment years):
 *    - Threshold: ₹1 Crore per financial year.
 *    - TDS Rate: 2% on aggregate cash withdrawals in excess of ₹1 Crore.
 * 3. Non-Filer Defaulter (Has NOT filed ITR for all 3 preceding assessment years):
 *    - Tier 1: 2% TDS on amount exceeding ₹20 Lakhs up to ₹1 Crore.
 *    - Tier 2: 5% TDS on amount exceeding ₹1 Crore.
 * 4. Co-operative Society Relief (Finance Act, 2023):
 *    - Threshold enhanced from ₹1 Crore to ₹3 Crores for withdrawals by co-operative societies.
 * 5. Exempt Payees: Government bodies, banking institutions, White Label ATM operators,
 *    authorized money changers, APMC traders/commission agents.
 */

export type PayeeCategory =
  | 'INDIVIDUAL_OR_BUSINESS'
  | 'COOPERATIVE_SOCIETY'
  | 'EXEMPT_ENTITY_GOVERNMENT_OR_BANK'
  | 'APMC_COMMISSION_AGENT';

export interface Section194nInput {
  payeeCategory: PayeeCategory;
  isRegularItrFiler: boolean; // Filed ITR in at least 1 of 3 preceding AYs
  currentWithdrawalAmount: number;
  priorWithdrawalsInFy: number;
  hasValidPan: boolean;
}

export interface Section194nResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  currentWithdrawal: number;
  aggregateWithdrawalsInFy: number;
  thresholdApplicable: number;
  tdsDeductedOnCurrentTx: number;
  totalTdsDeductedInFy: number;
  effectiveRateDescription: string;
  notes: string[];
}

export function calculateSection194nCashTds(input: Section194nInput): Section194nResult {
  const notes: string[] = [];
  const current = Math.max(0, input.currentWithdrawalAmount);
  const prior = Math.max(0, input.priorWithdrawalsInFy);
  const total = prior + current;

  // Rule 1: Exempt entities
  if (
    input.payeeCategory === 'EXEMPT_ENTITY_GOVERNMENT_OR_BANK' ||
    input.payeeCategory === 'APMC_COMMISSION_AGENT'
  ) {
    return {
      isTdsApplicable: false,
      exemptionGround:
        input.payeeCategory === 'EXEMPT_ENTITY_GOVERNMENT_OR_BANK'
          ? 'Statutory immunity: Government entities, banking companies, and ATM operators are exempt from Section 194N.'
          : 'APMC commission agents / traders are exempt under CBDT Notification No. 70/2019 upon furnishing declaration.',
      currentWithdrawal: current,
      aggregateWithdrawalsInFy: total,
      thresholdApplicable: 0,
      tdsDeductedOnCurrentTx: 0,
      totalTdsDeductedInFy: 0,
      effectiveRateDescription: '0% (Statutory Exemption)',
      notes: ['Exempt payee under Section 194N proviso.'],
    };
  }

  // Rule 2: Co-operative society enhanced threshold (Finance Act, 2023: ₹3 Crores)
  if (input.payeeCategory === 'COOPERATIVE_SOCIETY') {
    const THRESHOLD_COOP = 30000000; // ₹3 Crores
    const priorExcess = Math.max(0, prior - THRESHOLD_COOP);
    const totalExcess = Math.max(0, total - THRESHOLD_COOP);
    const newTaxable = Math.max(0, totalExcess - priorExcess);
    const tdsCurrent = Math.round(newTaxable * 0.02);
    const totalTds = Math.round(totalExcess * 0.02);

    notes.push('Finance Act 2023 Co-operative Society enhanced threshold of ₹3 Crores applied.');
    return {
      isTdsApplicable: tdsCurrent > 0,
      currentWithdrawal: current,
      aggregateWithdrawalsInFy: total,
      thresholdApplicable: THRESHOLD_COOP,
      tdsDeductedOnCurrentTx: tdsCurrent,
      totalTdsDeductedInFy: totalTds,
      effectiveRateDescription: '2% on aggregate cash withdrawals exceeding ₹3 Crores',
      notes,
    };
  }

  // Rule 3: Regular filer vs Non-filer hierarchy
  if (input.isRegularItrFiler) {
    // Regular filer: ₹1 Crore threshold, 2% TDS on excess
    const THRESHOLD_REGULAR = 10000000; // ₹1 Crore
    const priorExcess = Math.max(0, prior - THRESHOLD_REGULAR);
    const totalExcess = Math.max(0, total - THRESHOLD_REGULAR);
    const newTaxable = Math.max(0, totalExcess - priorExcess);
    const rate = input.hasValidPan ? 0.02 : 0.2; // 20% if no PAN under 206AA
    const tdsCurrent = Math.round(newTaxable * rate);
    const totalTds = Math.round(totalExcess * rate);

    notes.push('Compliant ITR filer: 2% TDS levied only on cumulative cash withdrawals above ₹1 Crore.');
    if (!input.hasValidPan) {
      notes.push('Penal 20% TDS under Section 206AA due to missing/invalid PAN.');
    }

    return {
      isTdsApplicable: tdsCurrent > 0,
      currentWithdrawal: current,
      aggregateWithdrawalsInFy: total,
      thresholdApplicable: THRESHOLD_REGULAR,
      tdsDeductedOnCurrentTx: tdsCurrent,
      totalTdsDeductedInFy: totalTds,
      effectiveRateDescription: input.hasValidPan ? '2% above ₹1 Crore' : '20% (Sec 206AA without PAN)',
      notes,
    };
  } else {
    // Non-filer: ₹20 Lakhs to ₹1 Crore @ 2%, above ₹1 Crore @ 5%
    const THRESHOLD_NON_FILER = 2000000; // ₹20 Lakhs
    const computeNonFilerTds = (amt: number): number => {
      if (amt <= 2000000) return 0;
      if (amt <= 10000000) {
        return Math.round((amt - 2000000) * 0.02);
      }
      // amt > 1 Crore: 2% on 80 Lakhs (₹1,60,000) + 5% on excess over 1 Crore
      const tier1 = 8000000 * 0.02; // 1,60,000
      const tier2 = (amt - 10000000) * 0.05;
      return Math.round(tier1 + tier2);
    };

    const priorTds = computeNonFilerTds(prior);
    const cumulativeTds = computeNonFilerTds(total);
    const currentTds = Math.max(0, cumulativeTds - priorTds);

    notes.push(
      'Non-Filer Strict Penalty: 2% TDS on withdrawals from ₹20 Lakhs to ₹1 Crore, escalated to 5% above ₹1 Crore.',
    );

    return {
      isTdsApplicable: currentTds > 0,
      currentWithdrawal: current,
      aggregateWithdrawalsInFy: total,
      thresholdApplicable: THRESHOLD_NON_FILER,
      tdsDeductedOnCurrentTx: currentTds,
      totalTdsDeductedInFy: cumulativeTds,
      effectiveRateDescription: '2% (₹20L - ₹1Cr), 5% (> ₹1Cr)',
      notes,
    };
  }
}
