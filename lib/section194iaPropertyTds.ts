export interface PropertyTds194iaInput {
  actualSaleConsiderationInr: number; // e.g. ₹85,00,000
  stampDutyValueInr: number; // e.g. ₹92,00,000 (higher SDV)
  isAgriculturalLand?: boolean; // 100% exempt from 194-IA
  hasSellerPanFurnished?: boolean;
}

export interface PropertyTds194iaReport {
  actualSaleConsiderationInr: number;
  stampDutyValueInr: number;
  statutoryThresholdInr: number; // ₹50,00,000
  isTdsApplicable: boolean;
  benchmarkBaseValueInr: number; // Higher of Consideration or SDV
  statutoryTdsRatePct: number; // 1% (or 20% without PAN)
  tdsDeductibleByBuyerInr: number;
  netRemittancePayableToSellerInr: number;
  complianceChallanForm: string; // Form 26QB
  tdsCertificateForm: string; // Form 16B
  isTanRequired: boolean; // No TAN required!
  statutoryAdvisory: string;
}

export const SEC_194IA_THRESHOLD_INR = 5000000; // ₹50 Lakhs
export const SEC_194IA_TDS_RATE_PCT = 1.0;
export const SEC_206AA_PENAL_RATE_PCT = 20.0;

/**
 * Validates Section 194-IA 1% TDS on property purchase exceeding ₹50,00,000,
 * enforcing withholding on the HIGHER of actual consideration or Stamp Duty Value (SDV).
 */
export function calculateSection194iaPropertyTds(input: PropertyTds194iaInput): PropertyTds194iaReport {
  if (input.isAgriculturalLand) {
    return {
      actualSaleConsiderationInr: input.actualSaleConsiderationInr,
      stampDutyValueInr: input.stampDutyValueInr,
      statutoryThresholdInr: SEC_194IA_THRESHOLD_INR,
      isTdsApplicable: false,
      benchmarkBaseValueInr: 0,
      statutoryTdsRatePct: 0,
      tdsDeductibleByBuyerInr: 0,
      netRemittancePayableToSellerInr: input.actualSaleConsiderationInr,
      complianceChallanForm: 'None (Agricultural land exempt)',
      tdsCertificateForm: 'None',
      isTanRequired: false,
      statutoryAdvisory: 'EXEMPT: Rural agricultural land is strictly excluded from Section 194-IA TDS provisions.',
    };
  }

  const price = Math.max(0, input.actualSaleConsiderationInr);
  const sdv = Math.max(0, input.stampDutyValueInr);
  const benchmark = Math.max(price, sdv);
  const isApplicable = benchmark >= SEC_194IA_THRESHOLD_INR;
  const hasPan = input.hasSellerPanFurnished ?? true;

  if (!isApplicable) {
    return {
      actualSaleConsiderationInr: price,
      stampDutyValueInr: sdv,
      statutoryThresholdInr: SEC_194IA_THRESHOLD_INR,
      isTdsApplicable: false,
      benchmarkBaseValueInr: benchmark,
      statutoryTdsRatePct: 0,
      tdsDeductibleByBuyerInr: 0,
      netRemittancePayableToSellerInr: price,
      complianceChallanForm: 'None (Below ₹50 Lakh threshold)',
      tdsCertificateForm: 'None',
      isTanRequired: false,
      statutoryAdvisory: `Property value of ₹${benchmark.toLocaleString('en-IN')} is below statutory ₹50 Lakh threshold. Zero TDS.`,
    };
  }

  const rate = hasPan ? SEC_194IA_TDS_RATE_PCT : SEC_206AA_PENAL_RATE_PCT;
  const tds = Math.round(benchmark * (rate / 100));
  const netPayable = Math.max(0, price - tds);

  return {
    actualSaleConsiderationInr: price,
    stampDutyValueInr: sdv,
    statutoryThresholdInr: SEC_194IA_THRESHOLD_INR,
    isTdsApplicable: true,
    benchmarkBaseValueInr: benchmark,
    statutoryTdsRatePct: rate,
    tdsDeductibleByBuyerInr: tds,
    netRemittancePayableToSellerInr: netPayable,
    complianceChallanForm: 'Form 26QB (PAN-based challan-cum-statement within 30 days)',
    tdsCertificateForm: 'Form 16B (Issue to seller within 15 days of filing Form 26QB)',
    isTanRequired: false,
    statutoryAdvisory: `MANDATORY TDS: Deduct 1% TDS (₹${tds.toLocaleString('en-IN')}) calculated on higher SDV/consideration of ₹${benchmark.toLocaleString('en-IN')}. File Form 26QB using PAN within 30 days of month end. Pay net ₹${netPayable.toLocaleString('en-IN')} to seller.`,
  };
}
