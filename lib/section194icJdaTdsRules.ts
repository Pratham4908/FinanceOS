/**
 * Feature 333: Section 194-IC Joint Development Agreement (JDA) 10% TDS & Monetary Consideration Sentinel
 *
 * Statutory References:
 * - Section 194-IC of the Income-tax Act, 1961 (inserted by Finance Act, 2017).
 * - Section 45(5A) of the Income-tax Act, 1961 (Taxation of Specified Agreement / JDA).
 *
 * Key Statutory Rules:
 * 1. Scope: Any person paying to a resident any sum by way of consideration, not being consideration
 *    in kind, under a specified agreement referred to in Section 45(5A) (Joint Development Agreement).
 * 2. Payees: Resident Individual or Hindu Undivided Family (HUF) transferring development rights
 *    over land or building to a real estate developer.
 * 3. Rate of TDS: 10% under Section 194-IC (20% if landowner lacks PAN under Section 206AA).
 * 4. Zero Minimum Threshold: Unlike Section 194-IA (which has a ₹50 Lakh threshold), Section 194-IC
 *    has NO MINIMUM THRESHOLD. Even an advance of ₹1,00,000 attracts 10% TDS.
 * 5. Monetary Consideration Only: In-kind consideration (flats, apartments, or commercial area
 *    transferred in the completed project) is NOT subjected to TDS under Section 194-IC.
 * 6. Year of Taxability under 45(5A): Full capital gain is taxable in the previous year in which
 *    the certificate of completion (CC) for the whole or part of the project is issued by the competent authority.
 */

export interface Section194icInput {
  isRegisteredSpecifiedAgreementUnder45_5A: boolean;
  isLandownerIndividualOrHuf: boolean;
  monetaryConsiderationPaid: number; // Advance / cash consideration paid by developer
  inKindFlatsEstimatedValue: number; // Value of built-up area (exempt from 194-IC)
  hasLandownerValidPan: boolean;
  hasCompletionCertificateBeenIssued: boolean; // Relevant for 45(5A) timing
}

export interface Section194icResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  monetaryConsideration: number;
  inKindConsiderationExemptFromTds: number;
  tdsRatePercent: number;
  tdsAmount: number;
  netMonetaryPayoutToLandowner: number;
  capitalGainTaxabilityYear: string;
  notes: string[];
}

export function calculateSection194icJdaTds(input: Section194icInput): Section194icResult {
  const notes: string[] = [];
  const monetary = Math.max(0, input.monetaryConsiderationPaid);
  const inKind = Math.max(0, input.inKindFlatsEstimatedValue);

  // Rule 1: JDA under Section 45(5A) check
  if (!input.isRegisteredSpecifiedAgreementUnder45_5A) {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Section 194-IC applies exclusively to specified registered Joint Development Agreements under Section 45(5A).',
      monetaryConsideration: monetary,
      inKindConsiderationExemptFromTds: inKind,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netMonetaryPayoutToLandowner: monetary,
      capitalGainTaxabilityYear: 'Standard transfer year under Section 45(1)',
      notes: ['Not a registered Section 45(5A) specified agreement.'],
    };
  }

  // Rule 2: Landowner must be Individual or HUF for Section 45(5A)/194-IC
  if (!input.isLandownerIndividualOrHuf) {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Landowner is not an Individual or HUF. Corporate or LLP landowners fall under normal transfer rules and Section 194-IA/194C.',
      monetaryConsideration: monetary,
      inKindConsiderationExemptFromTds: inKind,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netMonetaryPayoutToLandowner: monetary,
      capitalGainTaxabilityYear: 'Year of agreement execution',
      notes: ['Ineligible corporate/LLP landowner.'],
    };
  }

  // Rule 3: Monetary consideration check
  if (monetary === 0) {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Purely in-kind development agreement: No monetary consideration paid. Built-up area is exempt from Section 194-IC TDS.',
      monetaryConsideration: 0,
      inKindConsiderationExemptFromTds: inKind,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netMonetaryPayoutToLandowner: 0,
      capitalGainTaxabilityYear: input.hasCompletionCertificateBeenIssued
        ? 'Current FY (Completion Certificate issued)'
        : 'Future FY (When Completion Certificate is issued)',
      notes: ['Zero monetary consideration; in-kind flats exempt from TDS.'],
    };
  }

  // Rule 4: TDS calculation (10% standard, 20% without PAN)
  const rate = input.hasLandownerValidPan ? 10 : 20;
  const tdsAmount = Math.round((monetary * rate) / 100);
  const netMonetaryPayoutToLandowner = monetary - tdsAmount;

  const capitalGainTaxabilityYear = input.hasCompletionCertificateBeenIssued
    ? 'Current Assessment Year (Completion Certificate issued by competent municipal authority)'
    : 'Deferred under Section 45(5A) until Completion Certificate is issued';

  notes.push(
    input.hasLandownerValidPan
      ? 'Standard 10% TDS applied under Section 194-IC on monetary consideration.'
      : 'Penal 20% TDS applied under Section 206AA due to missing landowner PAN.',
  );
  notes.push(
    `In-Kind Relief: ₹${inKind.toLocaleString('en-IN')} built-up flat area value is strictly exempt from Section 194-IC TDS.`,
  );
  notes.push('Zero threshold rule: Section 194-IC applies to any amount without ₹50L minimum.');

  return {
    isTdsApplicable: true,
    monetaryConsideration: monetary,
    inKindConsiderationExemptFromTds: inKind,
    tdsRatePercent: rate,
    tdsAmount,
    netMonetaryPayoutToLandowner,
    capitalGainTaxabilityYear,
    notes,
  };
}
