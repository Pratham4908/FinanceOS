/**
 * Feature 342: Section 50CA & Section 56(2)(x) Unquoted Shares Rule 11UA Valuation & Anti-Abuse Engine
 *
 * Statutory References:
 * - Section 50CA of the Income-tax Act, 1961 (Deemed Consideration for Transfer of Unquoted Shares).
 * - Section 56(2)(x)(c) of the Income-tax Act, 1961 (Tax on Inadequate Consideration for Buyer).
 * - Rule 11UA(1)(c)(b) of the Income-tax Rules, 1962 (Fair Market Value of Unquoted Equity Shares).
 *
 * Key Statutory Rules:
 * 1. Rule 11UA Asset-Breakup Formula:
 *    FMV per share = [(A + B + C + D) - L] * (PV / PE)
 *    where:
 *    - A = Book value of other balance sheet assets (excluding B, C, D and deferred tax).
 *    - B = Fair market value of jewellery and artistic works held.
 *    - C = Fair market value of shares and securities held.
 *    - D = Stamp duty value (SDV) of immovable property held.
 *    - L = Book value of liabilities (excluding equity share capital, reserves & surplus, provisions).
 *    - PV = Paid up value of such equity share.
 *    - PE = Total amount of paid up equity share capital.
 * 2. Seller Tax Impact (Section 50CA):
 *    - Where actual consideration < Rule 11UA FMV, the FMV is deemed to be the full value of
 *      consideration for computing Capital Gains (STCG/LTCG).
 * 3. Buyer Tax Impact (Section 56(2)(x)):
 *    - Where (Rule 11UA FMV - Actual Consideration) > ₹50,000 threshold, the entire difference
 *      is taxed as deemed income under "Income from Other Sources" in the hands of the buyer!
 */

export interface Rule11uaBalanceSheetInput {
  bookValueOfOtherAssetsA: number;
  marketValueOfJewelleryB: number;
  fairValueOfSecuritiesC: number;
  stampDutyValueOfRealEstateD: number;
  bookValueOfLiabilitiesL: number;
  totalPaidUpEquityCapitalPE: number;
  paidUpValueOfOneSharePV: number;
  numberOfSharesTransferred: number;
  actualAgreedPricePerShare: number;
  sellerOriginalCostOfAcquisition: number; // Per share
  isLongTermCapitalAsset: boolean;
}

export interface Rule11uaResult {
  netAssetValueCompany: number; // (A+B+C+D) - L
  rule11uaFmvPerShare: number;
  totalRule11uaFmv: number;
  totalActualConsideration: number;
  isSection50CaTriggeredForSeller: boolean;
  deemedSaleConsiderationForSeller: number;
  capitalGainsComputedOnFmv: number;
  isSection56_2_x_TriggeredForBuyer: boolean;
  buyerDeemedIncomeUnderOtherSources: number;
  notes: string[];
}

export const SECTION_56_2_X_THRESHOLD = 50000; // ₹50,000

export function calculateRule11uaAndAntiAbuse(
  input: Rule11uaBalanceSheetInput,
): Rule11uaResult {
  const notes: string[] = [];

  const A = Math.max(0, input.bookValueOfOtherAssetsA);
  const B = Math.max(0, input.marketValueOfJewelleryB);
  const C = Math.max(0, input.fairValueOfSecuritiesC);
  const D = Math.max(0, input.stampDutyValueOfRealEstateD);
  const L = Math.max(0, input.bookValueOfLiabilitiesL);
  const PE = Math.max(1, input.totalPaidUpEquityCapitalPE);
  const PV = Math.max(1, input.paidUpValueOfOneSharePV);
  const sharesCount = Math.max(1, input.numberOfSharesTransferred);

  // Rule 11UA NAV = (A + B + C + D) - L
  const totalAssets = A + B + C + D;
  const netAssetValueCompany = Math.max(0, totalAssets - L);

  // FMV per share = NAV * (PV / PE)
  const rule11uaFmvPerShare = Math.round((netAssetValueCompany * (PV / PE)) * 100) / 100;
  const totalRule11uaFmv = Math.round(rule11uaFmvPerShare * sharesCount);
  const totalActualConsideration = Math.round(input.actualAgreedPricePerShare * sharesCount);

  // Rule 2: Section 50CA Seller Impact
  const isSection50CaTriggeredForSeller = totalActualConsideration < totalRule11uaFmv;
  const deemedSaleConsiderationForSeller = isSection50CaTriggeredForSeller
    ? totalRule11uaFmv
    : totalActualConsideration;

  const totalCostOfAcquisition = Math.round(input.sellerOriginalCostOfAcquisition * sharesCount);
  const capitalGainsComputedOnFmv = Math.max(0, deemedSaleConsiderationForSeller - totalCostOfAcquisition);

  if (isSection50CaTriggeredForSeller) {
    notes.push(
      `Section 50CA Anti-Abuse Triggered: Actual price (₹${input.actualAgreedPricePerShare}/share) is below Rule 11UA FMV (₹${rule11uaFmvPerShare}/share). Capital gains computed on deemed consideration of ₹${totalRule11uaFmv.toLocaleString('en-IN')}.`,
    );
  } else {
    notes.push(
      'Section 50CA Compliant: Actual agreed consideration meets or exceeds Rule 11UA statutory FMV.',
    );
  }

  // Rule 3: Section 56(2)(x) Buyer Impact
  const undervaluationDifference = Math.max(0, totalRule11uaFmv - totalActualConsideration);
  const isSection56_2_x_TriggeredForBuyer = undervaluationDifference > SECTION_56_2_X_THRESHOLD;
  const buyerDeemedIncomeUnderOtherSources = isSection56_2_x_TriggeredForBuyer
    ? undervaluationDifference
    : 0;

  if (isSection56_2_x_TriggeredForBuyer) {
    notes.push(
      `Section 56(2)(x) Penalty on Buyer: Undervaluation difference of ₹${undervaluationDifference.toLocaleString('en-IN')} exceeds statutory ₹50,000 threshold and is taxable as Income from Other Sources.`,
    );
  } else if (undervaluationDifference > 0) {
    notes.push(
      `Buyer safe under Section 56(2)(x): Undervaluation difference ₹${undervaluationDifference.toLocaleString('en-IN')} <= ₹${SECTION_56_2_X_THRESHOLD.toLocaleString('en-IN')}.`,
    );
  }

  return {
    netAssetValueCompany,
    rule11uaFmvPerShare,
    totalRule11uaFmv,
    totalActualConsideration,
    isSection50CaTriggeredForSeller,
    deemedSaleConsiderationForSeller,
    capitalGainsComputedOnFmv,
    isSection56_2_x_TriggeredForBuyer,
    buyerDeemedIncomeUnderOtherSources,
    notes,
  };
}
