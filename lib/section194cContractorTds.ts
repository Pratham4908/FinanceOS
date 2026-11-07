/**
 * Feature 207: Section 194C 1% vs 2% Contractor TDS & Sub-Contractor Threshold Radar
 * Reference: Section 194C of Income Tax Act 1961, Section 194C(6) goods transport operator exemption.
 */

export type ContractorEntityType = "INDIVIDUAL_OR_HUF" | "COMPANY_OR_PARTNERSHIP_OR_LLP";

export interface Section194cInput {
  contractorType: ContractorEntityType;
  singleInvoiceAmount: number;
  aggregatePaymentsInFy: number;
  isGoodsTransportOperatorOwningUnder10Vehicles: boolean; // Section 194C(6) exemption
  contractorHasValidPan: boolean;
}

export interface Section194cResult {
  isTdsApplicable: boolean;
  statutorySingleThreshold: number; // ₹30,000
  statutoryAggregateThreshold: number; // ₹1,00,000
  tdsRate: number; // 1% for Ind/HUF, 2% for Corporate/Firm, 20% if no PAN (Sec 206AA)
  tdsDeductibleAmount: number;
  netPayoutToContractor: number;
  isTransportExemptionApplied: boolean;
  complianceGuidance: string;
}

const SECTION_194C_SINGLE_THRESHOLD = 30000; // ₹30,000 single bill
const SECTION_194C_AGGREGATE_THRESHOLD = 100000; // ₹1,00,000 annual aggregate

export function calculateSection194cContractorTds(input: Section194cInput): Section194cResult {
  const {
    contractorType,
    singleInvoiceAmount,
    aggregatePaymentsInFy,
    isGoodsTransportOperatorOwningUnder10Vehicles,
    contractorHasValidPan,
  } = input;

  // Exception 1: Section 194C(6) Transport Operator Exemption:
  // If contractor is engaged in the business of plying, hiring or leasing goods carriages and owns <= 10 goods carriages at any time during previous year, and furnishes declaration with PAN -> ZERO TDS!
  if (isGoodsTransportOperatorOwningUnder10Vehicles && contractorHasValidPan) {
    return {
      isTdsApplicable: false,
      statutorySingleThreshold: SECTION_194C_SINGLE_THRESHOLD,
      statutoryAggregateThreshold: SECTION_194C_AGGREGATE_THRESHOLD,
      tdsRate: 0,
      tdsDeductibleAmount: 0,
      netPayoutToContractor: singleInvoiceAmount,
      isTransportExemptionApplied: true,
      complianceGuidance:
        "Section 194C(6) exemption satisfied: Goods carriage transport operator owns <= 10 carriages and provided valid PAN declaration. Zero TDS withheld.",
    };
  }

  // Threshold Rule: TDS applies if:
  // (a) Any single invoice exceeds ₹30,000, OR
  // (b) Aggregate payments credited/paid in the FY exceeds ₹1,00,000
  const isThresholdCrossed =
    singleInvoiceAmount > SECTION_194C_SINGLE_THRESHOLD ||
    aggregatePaymentsInFy > SECTION_194C_AGGREGATE_THRESHOLD;

  if (!isThresholdCrossed) {
    return {
      isTdsApplicable: false,
      statutorySingleThreshold: SECTION_194C_SINGLE_THRESHOLD,
      statutoryAggregateThreshold: SECTION_194C_AGGREGATE_THRESHOLD,
      tdsRate: 0,
      tdsDeductibleAmount: 0,
      netPayoutToContractor: singleInvoiceAmount,
      isTransportExemptionApplied: false,
      complianceGuidance: `Invoice within ₹30,000 and annual aggregate within ₹1,00,000. No Section 194C TDS required.`,
    };
  }

  // Rates:
  // 1% for Individual / HUF
  // 2% for Others (Company, Firm, LLP, AOP, BOI)
  // 20% under Section 206AA if no PAN
  let rate = contractorType === "INDIVIDUAL_OR_HUF" ? 1 : 2;
  if (!contractorHasValidPan) {
    rate = 20; // Penal rate
  }

  const tdsAmount = Math.round((singleInvoiceAmount * rate) / 100);

  return {
    isTdsApplicable: true,
    statutorySingleThreshold: SECTION_194C_SINGLE_THRESHOLD,
    statutoryAggregateThreshold: SECTION_194C_AGGREGATE_THRESHOLD,
    tdsRate: rate,
    tdsDeductibleAmount: tdsAmount,
    netPayoutToContractor: singleInvoiceAmount - tdsAmount,
    isTransportExemptionApplied: false,
    complianceGuidance: contractorHasValidPan
      ? `${rate}% TDS deducted under Section 194C (${contractorType === "INDIVIDUAL_OR_HUF" ? "Individual/HUF 1%" : "Corporate/Firm 2%"}) on invoice of ₹${singleInvoiceAmount.toLocaleString()}.`
      : "Penal 20% TDS deducted under Section 206AA due to missing contractor PAN.",
  };
}

