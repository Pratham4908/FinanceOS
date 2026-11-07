/**
 * Feature 287: Section 194C Contractor TDS & Form 15J Exemption for Small Goods Transporters
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 194C(1): TDS on payments to resident contractors:
 *   - 1% for Individual / HUF contractors
 *   - 2% for Companies, Firms, LLPs, AOPs, BOIs
 * - Statutory Exemption Thresholds under Section 194C(5):
 *   - Single invoice <= ₹30,000
 *   - Aggregate sum in financial year <= ₹1,00,000
 * - Section 194C(6) Goods Transport Exemption:
 *   - No TDS shall be deducted from payments made to a contractor who is engaged in the business
 *     of plying, hiring, or leasing goods carriages, provided:
 *     1) The contractor owns NOT MORE THAN 10 goods carriages at any time during the previous year.
 *     2) The contractor furnishes their Permanent Account Number (PAN).
 *     3) The contractor submits a declaration (Form 15I) to the payer, which the payer files in Form 15J.
 * - Section 206AA Penal Provision:
 *   - If PAN is invalid or not furnished, TDS rate is 20% flat regardless of exemption.
 */

export type ContractorEntityType = "INDIVIDUAL_HUF" | "COMPANY_FIRM_LLP";

export interface TransporterTdsInput {
  invoiceAmount: number;
  aggregateFinancialYearPayments: number;
  contractorType: ContractorEntityType;
  isGoodsTransportContractor: boolean;
  ownsTenOrFewerGoodsCarriages: boolean;
  hasValidPan: boolean;
  hasSubmittedForm15IDeclaration: boolean;
}

export interface TransporterTdsResult {
  tdsApplicable: boolean;
  tdsRatePercent: number;
  tdsAmount: number;
  netPayableToContractor: number;
  exemptionReason?: string;
  isForm15JRequired: boolean;
  penalRateApplied: boolean;
  auditTrail: string[];
}

export const SEC_194C_SINGLE_INVOICE_THRESHOLD = 30000;
export const SEC_194C_AGGREGATE_FY_THRESHOLD = 100000;
export const SEC_194C_MAX_CARRIAGES_EXEMPTION = 10;

export function evaluateSection194cTransporterTds(input: TransporterTdsInput): TransporterTdsResult {
  const {
    invoiceAmount,
    aggregateFinancialYearPayments,
    contractorType,
    isGoodsTransportContractor,
    ownsTenOrFewerGoodsCarriages,
    hasValidPan,
    hasSubmittedForm15IDeclaration,
  } = input;

  const auditTrail: string[] = [];

  // 1. Missing or Invalid PAN check (Section 206AA)
  if (!hasValidPan) {
    const tdsRate = 20;
    const tdsAmount = Math.round((invoiceAmount * tdsRate) / 100);
    auditTrail.push("Section 206AA: Non-furnishing of valid PAN triggers flat 20% penal TDS rate.");
    return {
      tdsApplicable: true,
      tdsRatePercent: tdsRate,
      tdsAmount,
      netPayableToContractor: invoiceAmount - tdsAmount,
      isForm15JRequired: false,
      penalRateApplied: true,
      auditTrail,
    };
  }

  // 2. Section 194C(6) Goods Transporter Exemption Check
  if (isGoodsTransportContractor) {
    if (ownsTenOrFewerGoodsCarriages && hasSubmittedForm15IDeclaration) {
      auditTrail.push(
        "Section 194C(6) Exemption granted: Contractor owns <= 10 goods carriages and furnished PAN with Form 15I declaration."
      );
      auditTrail.push("Payer must submit quarterly particulars in Form 15J to the Income Tax Department.");
      return {
        tdsApplicable: false,
        tdsRatePercent: 0,
        tdsAmount: 0,
        netPayableToContractor: invoiceAmount,
        exemptionReason: "Section 194C(6) Transporter Exemption (<= 10 vehicles + PAN + Form 15I)",
        isForm15JRequired: true,
        penalRateApplied: false,
        auditTrail,
      };
    } else if (!ownsTenOrFewerGoodsCarriages) {
      auditTrail.push(
        `Contractor owns more than 10 goods carriages; Section 194C(6) small transporter exemption is denied.`
      );
    } else if (!hasSubmittedForm15IDeclaration) {
      auditTrail.push(
        "Declaration under Form 15I was not submitted by the transporter; Section 194C(6) exemption cannot be applied."
      );
    }
  }

  // 3. Monetary Threshold Check under Section 194C(5)
  const totalFyPayments = aggregateFinancialYearPayments + invoiceAmount;
  const exceedsSingleThreshold = invoiceAmount > SEC_194C_SINGLE_INVOICE_THRESHOLD;
  const exceedsAggregateThreshold = totalFyPayments > SEC_194C_AGGREGATE_FY_THRESHOLD;

  if (!exceedsSingleThreshold && !exceedsAggregateThreshold) {
    auditTrail.push(
      `Invoice (₹${invoiceAmount.toLocaleString("en-IN")}) <= ₹${SEC_194C_SINGLE_INVOICE_THRESHOLD.toLocaleString("en-IN")} and FY aggregate (₹${totalFyPayments.toLocaleString("en-IN")}) <= ₹${SEC_194C_AGGREGATE_FY_THRESHOLD.toLocaleString("en-IN")}. Below statutory threshold.`
    );
    return {
      tdsApplicable: false,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToContractor: invoiceAmount,
      exemptionReason: "Below Section 194C(5) threshold (Single <= ₹30k & Aggregate <= ₹1L)",
      isForm15JRequired: false,
      penalRateApplied: false,
      auditTrail,
    };
  }

  // 4. Standard Section 194C deduction
  const standardRate = contractorType === "INDIVIDUAL_HUF" ? 1 : 2;
  const tdsAmount = Math.round((invoiceAmount * standardRate) / 100);

  auditTrail.push(
    `TDS deducted under Section 194C at ${standardRate}% for ${
      contractorType === "INDIVIDUAL_HUF" ? "Individual/HUF" : "Company/Firm/LLP"
    }. Threshold exceeded.`
  );

  return {
    tdsApplicable: true,
    tdsRatePercent: standardRate,
    tdsAmount,
    netPayableToContractor: invoiceAmount - tdsAmount,
    isForm15JRequired: false,
    penalRateApplied: false,
    auditTrail,
  };
}

