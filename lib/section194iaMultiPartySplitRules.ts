/**
 * Feature 343: Section 194-IA ₹50 Lakh Real Estate TDS Multi-Party Split Sentinel
 *
 * Statutory References:
 * - Section 194-IA of the Income-tax Act, 1961.
 * - Finance (No. 2) Act, 2024 Amendment (Explanation to Section 194-IA(2) effective October 1, 2024).
 *
 * Key Statutory Rules:
 * 1. Budget 2024 Anti-Avoidance Fix: Where there is more than one transferor (co-sellers) or
 *    transferee (co-buyers) in respect of an immovable property, the ₹50,00,000 threshold
 *    is evaluated on the AGGREGATE property value (consideration or stamp duty value).
 * 2. Mandatory Withholding on Sub-₹50L Shares: If total property consideration is ₹80 Lakhs,
 *    two co-buyers paying ₹40 Lakhs each MUST BOTH deduct 1% TDS on their ₹40 Lakh shares!
 * 3. Highest of Consideration vs Stamp Duty Value (Section 194-IA(1)):
 *    TDS is deducted on the higher of Actual Agreement Value or Stamp Duty Value (SDV).
 * 4. Resident Transferor Only: Applies strictly to payments made to a resident transferor.
 *    Payments to Non-Resident Indians (NRIs) fall under Section 195.
 * 5. Filing: Form 26QB challan-cum-statement within 30 days from end of month of deduction.
 */

export interface CoBuyerShare {
  buyerName: string;
  sharePercentage: number; // e.g. 50%
  hasValidPan: boolean;
}

export interface CoSellerShare {
  sellerName: string;
  sharePercentage: number; // e.g. 50%
  isResident: boolean;
  hasValidPan: boolean;
}

export interface Section194iaMultiPartyInput {
  propertyAgreedConsideration: number;
  propertyStampDutyValue: number;
  isAgriculturalLand: boolean;
  coBuyers: CoBuyerShare[];
  coSellers: CoSellerShare[];
  transactionDateIsOnOrAfterOct1_2024: boolean;
}

export interface IndividualBuyerWithholding {
  buyerName: string;
  shareValueAmount: number;
  tdsRatePercent: number;
  tdsDeductible: number;
  netPaymentToSellers: number;
  form26QbRequired: boolean;
}

export interface Section194iaMultiPartyResult {
  isTdsMandatory: boolean;
  exemptionGround?: string;
  benchmarkPropertyValue: number; // Higher of Consideration or SDV
  statutoryThreshold: number; // ₹50,00,000
  totalTdsAcrossAllBuyers: number;
  buyerWithholdings: IndividualBuyerWithholding[];
  isBudget2024AggregateRuleEnforced: boolean;
  notes: string[];
}

export const REAL_ESTATE_194IA_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection194iaMultiPartyTds(
  input: Section194iaMultiPartyInput,
): Section194iaMultiPartyResult {
  const notes: string[] = [];
  const benchmarkPropertyValue = Math.max(
    input.propertyAgreedConsideration,
    input.propertyStampDutyValue,
  );

  // Rule 1: Agricultural land exclusion
  if (input.isAgriculturalLand) {
    return {
      isTdsMandatory: false,
      exemptionGround:
        'Agricultural land is explicitly excluded from the definition of immovable property under Section 194-IA.',
      benchmarkPropertyValue,
      statutoryThreshold: REAL_ESTATE_194IA_THRESHOLD,
      totalTdsAcrossAllBuyers: 0,
      buyerWithholdings: [],
      isBudget2024AggregateRuleEnforced: false,
      notes: ['Exempt: Agricultural land outside Section 194-IA scope.'],
    };
  }

  // Rule 2: Budget 2024 Aggregate Property Value Threshold check
  const isBudget2024AggregateRuleEnforced = input.transactionDateIsOnOrAfterOct1_2024;
  const isTdsMandatory = benchmarkPropertyValue >= REAL_ESTATE_194IA_THRESHOLD;

  if (!isTdsMandatory) {
    return {
      isTdsMandatory: false,
      exemptionGround: `Total property value (₹${benchmarkPropertyValue.toLocaleString('en-IN')}) does not exceed the statutory threshold of ₹${REAL_ESTATE_194IA_THRESHOLD.toLocaleString('en-IN')}.`,
      benchmarkPropertyValue,
      statutoryThreshold: REAL_ESTATE_194IA_THRESHOLD,
      totalTdsAcrossAllBuyers: 0,
      buyerWithholdings: [],
      isBudget2024AggregateRuleEnforced,
      notes: [
        `Under-threshold exemption: Property benchmark ₹${benchmarkPropertyValue.toLocaleString('en-IN')} < ₹${REAL_ESTATE_194IA_THRESHOLD.toLocaleString('en-IN')}.`,
      ],
    };
  }

  notes.push(
    isBudget2024AggregateRuleEnforced
      ? 'Budget 2024 Aggregate Rule Enforced: Entire property exceeds ₹50 Lakhs; all co-buyers must deduct 1% TDS on their proportionate share.'
      : 'Standard Section 194-IA evaluation on property benchmark value.',
  );

  // Rule 3: Compute individual buyer withholdings
  const buyerWithholdings: IndividualBuyerWithholding[] = [];
  let totalTdsAcrossAllBuyers = 0;

  for (const buyer of input.coBuyers) {
    const buyerShareValue = Math.round((benchmarkPropertyValue * buyer.sharePercentage) / 100);
    // 1% normal TDS, 20% if seller lacks PAN
    const allSellersHavePan = input.coSellers.every((s) => s.hasValidPan);
    const rate = allSellersHavePan ? 1 : 20;

    const tdsDeductible = Math.round((buyerShareValue * rate) / 100);
    totalTdsAcrossAllBuyers += tdsDeductible;

    buyerWithholdings.push({
      buyerName: buyer.buyerName,
      shareValueAmount: buyerShareValue,
      tdsRatePercent: rate,
      tdsDeductible,
      netPaymentToSellers: buyerShareValue - tdsDeductible,
      form26QbRequired: true,
    });
  }

  notes.push(
    `Total TDS Deductible across all co-buyers: ₹${totalTdsAcrossAllBuyers.toLocaleString('en-IN')}.`,
  );
  notes.push('Each co-buyer must file a separate Form 26QB for each co-seller.');

  return {
    isTdsMandatory: true,
    benchmarkPropertyValue,
    statutoryThreshold: REAL_ESTATE_194IA_THRESHOLD,
    totalTdsAcrossAllBuyers,
    buyerWithholdings,
    isBudget2024AggregateRuleEnforced,
    notes,
  };
}
