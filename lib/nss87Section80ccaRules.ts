/**
 * Feature 329: National Savings Scheme (NSS-87) Principal & Accrued Interest Section 80CCA Exit Engine
 *
 * Statutory References:
 * - Section 80CCA of the Income-tax Act, 1961 (National Savings Scheme 1987).
 * - Section 194EE of the Income-tax Act, 1961 (TDS on payments in respect of deposits under NSS).
 * - CBDT Circular No. 527 dated 09.12.1988 (Exemption on death of depositor).
 *
 * Key Statutory Rules:
 * 1. Lifetime Withdrawal Taxation (Section 80CCA(2)):
 *    - Any withdrawal of principal or accrued interest during the depositor's lifetime is
 *      100% deemed income of the year of withdrawal and taxed at the taxpayer's slab rate.
 * 2. Death Exemption (Section 80CCA(2) Proviso):
 *    - Amounts received by nominees or legal heirs on the demise of the original depositor
 *      are COMPLETELY TAX-FREE and immune from income tax.
 * 3. Section 194EE TDS:
 *    - TDS @ 20% is deductible by the Post Office / Bank on payments exceeding ₹2,500 in a FY.
 *    - Proviso to Section 194EE: No TDS is deductible where payment is made to the heirs of the deceased depositor.
 * 4. Form 15G / 15H Waiver:
 *    - Senior citizens and eligible depositors can submit Form 15G/15H to waive Section 194EE TDS.
 */

export interface Nss87WithdrawalInput {
  isOriginalDepositorAlive: boolean; // False if paid to legal heir / nominee on death
  principalAmountWithdrawn: number;
  accruedInterestWithdrawn: number;
  hasFurnishedForm15Gor15H: boolean;
  hasValidPan: boolean;
  depositorMarginalTaxRate: number; // e.g. 0.30
}

export interface Nss87WithdrawalResult {
  totalGrossPayout: number;
  isFullyTaxExemptOnDeath: boolean;
  deemedTaxableIncome: number;
  isTdsApplicable: boolean;
  tdsRatePercent: number;
  tdsDeducted: number;
  netCashReceived: number;
  estTaxLiabilityAtSlabRate: number;
  notes: string[];
}

export const SECTION_194EE_THRESHOLD = 2500; // ₹2,500

export function calculateNss87Exit(input: Nss87WithdrawalInput): Nss87WithdrawalResult {
  const notes: string[] = [];
  const principal = Math.max(0, input.principalAmountWithdrawn);
  const interest = Math.max(0, input.accruedInterestWithdrawn);
  const totalGrossPayout = principal + interest;

  // Rule 1: Demise of original depositor -> Legal heir exemption under Section 80CCA(2) proviso
  if (!input.isOriginalDepositorAlive) {
    notes.push(
      'Section 80CCA(2) Proviso & Circular 527: Entire NSS-87 corpus paid to legal heirs/nominees on death is 100% TAX-FREE.',
    );
    notes.push('Section 194EE Proviso: 0% TDS applies to death payouts to heirs.');

    return {
      totalGrossPayout,
      isFullyTaxExemptOnDeath: true,
      deemedTaxableIncome: 0,
      isTdsApplicable: false,
      tdsRatePercent: 0,
      tdsDeducted: 0,
      netCashReceived: totalGrossPayout,
      estTaxLiabilityAtSlabRate: 0,
      notes,
    };
  }

  // Rule 2: Lifetime withdrawal is 100% deemed income under Section 80CCA(2)
  const deemedTaxableIncome = totalGrossPayout;
  notes.push(
    'Section 80CCA(2): Lifetime withdrawal of principal and interest is fully taxable as Income from Other Sources.',
  );

  // Rule 3: Section 194EE TDS (20% on payouts > ₹2,500, unless Form 15G/15H furnished)
  let isTdsApplicable = false;
  let tdsRatePercent = 0;
  let tdsDeducted = 0;

  if (totalGrossPayout > SECTION_194EE_THRESHOLD) {
    if (input.hasFurnishedForm15Gor15H) {
      notes.push('Form 15G / Form 15H accepted: Section 194EE TDS waived.');
    } else {
      isTdsApplicable = true;
      tdsRatePercent = input.hasValidPan ? 20 : 20; // 20% statutory rate
      tdsDeducted = Math.round((totalGrossPayout * tdsRatePercent) / 100);
      notes.push(
        `Section 194EE: 20% TDS (₹${tdsDeducted.toLocaleString('en-IN')}) deducted as payout exceeds ₹2,500 threshold.`,
      );
    }
  } else {
    notes.push(
      `Under-threshold exemption: Payout ₹${totalGrossPayout.toLocaleString('en-IN')} <= ₹${SECTION_194EE_THRESHOLD.toLocaleString('en-IN')}.`,
    );
  }

  const netCashReceived = totalGrossPayout - tdsDeducted;
  const estTaxLiabilityAtSlabRate = Math.round(
    deemedTaxableIncome * input.depositorMarginalTaxRate * 1.04,
  );

  return {
    totalGrossPayout,
    isFullyTaxExemptOnDeath: false,
    deemedTaxableIncome,
    isTdsApplicable,
    tdsRatePercent,
    tdsDeducted,
    netCashReceived,
    estTaxLiabilityAtSlabRate,
    notes,
  };
}
