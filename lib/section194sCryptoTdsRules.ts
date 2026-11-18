/**
 * Feature 330: Section 194-S Virtual Digital Asset (VDA / Crypto) 1% TDS & ₹50,000 / ₹10,000 Threshold Matrix
 *
 * Statutory References:
 * - Section 194-S of the Income-tax Act, 1961 (inserted by Finance Act, 2022).
 * - Section 2(47A) (Definition of Virtual Digital Asset).
 * - Section 115BBH (Flat 30% Tax on VDA Gains with zero deduction/loss setoff).
 * - CBDT Circular No. 13/2022 dated 22.06.2022 & Circular No. 14/2022 dated 28.06.2022.
 *
 * Key Statutory Rules:
 * 1. Scope: Any person paying to a resident consideration for transfer of a Virtual Digital Asset (crypto/NFT).
 * 2. Rate of TDS: 1% of gross consideration (20% if recipient lacks PAN under Section 206AA).
 * 3. Dual Threshold Matrix:
 *    - Specified Person: ₹50,000 aggregate in FY.
 *      (Individual/HUF with no business income, or business turnover <= ₹1 Cr / profession <= ₹50 Lakhs).
 *    - Non-Specified Person (Corporates, LLPs, high-turnover traders): ₹10,000 aggregate in FY.
 * 4. Crypto-to-Crypto Exchange / In-Kind Transfer:
 *    - Both legs of the transaction trigger 1% TDS!
 *    - Payor/exchange must ensure advance tax payment before releasing crypto tokens.
 * 5. Interaction with Section 194-O: If 194-S applies to an e-commerce crypto exchange,
 *    Section 194-S prevails and 194-O does not apply.
 */

export interface Section194sInput {
  isBuyerSpecifiedPerson: boolean; // Individual without business or under ₹1Cr turnover
  currentCryptoTransferValue: number;
  priorCryptoTransfersInFy: number;
  isCryptoToCryptoOrInKind: boolean;
  hasSellerValidPan: boolean;
  sellerAcquisitionCost: number; // For informational 115BBH 30% liability
}

export interface Section194sResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  transferValue: number;
  cumulativeTransferInFy: number;
  applicableThreshold: number; // ₹50,000 or ₹10,000
  tdsRatePercent: number;
  tdsAmount: number;
  netPayoutToSeller: number;
  isDualLegTdsRequired: boolean;
  section115bbhEstimated30PercentTax: number;
  notes: string[];
}

export const SPECIFIED_PERSON_CRYPTO_THRESHOLD = 50000; // ₹50k
export const NON_SPECIFIED_PERSON_CRYPTO_THRESHOLD = 10000; // ₹10k

export function calculateSection194sCryptoTds(input: Section194sInput): Section194sResult {
  const notes: string[] = [];
  const currentVal = Math.max(0, input.currentCryptoTransferValue);
  const priorVal = Math.max(0, input.priorCryptoTransfersInFy);
  const totalVal = priorVal + currentVal;

  const threshold = input.isBuyerSpecifiedPerson
    ? SPECIFIED_PERSON_CRYPTO_THRESHOLD
    : NON_SPECIFIED_PERSON_CRYPTO_THRESHOLD;

  // Informational 115BBH calculation
  const rawGain = Math.max(0, currentVal - Math.max(0, input.sellerAcquisitionCost));
  const section115bbhEstimated30PercentTax = Math.round(rawGain * 0.312); // 30% + 4% cess

  // Rule 1: Threshold check
  if (totalVal <= threshold) {
    return {
      isTdsApplicable: false,
      exemptionGround: `Cumulative crypto transfers in FY (₹${totalVal.toLocaleString('en-IN')}) do not exceed statutory threshold of ₹${threshold.toLocaleString('en-IN')} for ${input.isBuyerSpecifiedPerson ? 'Specified Person' : 'Corporate/Non-Specified Buyer'}.`,
      transferValue: currentVal,
      cumulativeTransferInFy: totalVal,
      applicableThreshold: threshold,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayoutToSeller: currentVal,
      isDualLegTdsRequired: false,
      section115bbhEstimated30PercentTax,
      notes: [
        `Under-threshold exemption: ₹${totalVal.toLocaleString('en-IN')} <= ₹${threshold.toLocaleString('en-IN')}.`,
      ],
    };
  }

  // Rule 2: Rate of TDS (1% normal, 20% without PAN)
  const rate = input.hasSellerValidPan ? 1 : 20;

  // TDS applied on current transfer (or cumulative if crossing threshold on this tx)
  const taxableBase = priorVal < threshold ? totalVal : currentVal;
  const tdsAmount = Math.round((taxableBase * rate) / 100);
  const netPayoutToSeller = currentVal - tdsAmount;

  // Rule 3: Crypto-to-crypto dual leg guard
  const isDualLegTdsRequired = input.isCryptoToCryptoOrInKind;
  if (isDualLegTdsRequired) {
    notes.push(
      'Crypto-to-Crypto Trade: Under CBDT Circular 13/2022, both parties are transferors; 1% TDS applies to BOTH legs of the swap.',
    );
  } else {
    notes.push('Standard Fiat-to-Crypto trade: 1% TDS deducted from INR payout.');
  }

  notes.push(
    input.hasSellerValidPan
      ? 'Standard 1% TDS under Section 194-S.'
      : 'Penal 20% TDS under Section 206AA due to missing seller PAN.',
  );
  notes.push(
    `Section 115BBH Reminder: Net gains are taxable at flat 30% (+4% cess) with zero deduction for expenses except purchase cost.`,
  );

  return {
    isTdsApplicable: true,
    transferValue: currentVal,
    cumulativeTransferInFy: totalVal,
    applicableThreshold: threshold,
    tdsRatePercent: rate,
    tdsAmount,
    netPayoutToSeller,
    isDualLegTdsRequired,
    section115bbhEstimated30PercentTax,
    notes,
  };
}
