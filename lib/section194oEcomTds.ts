export type SellerEntityType = 'INDIVIDUAL_OR_HUF' | 'COMPANY_OR_PARTNERSHIP_FIRM';

export interface Section194oInput {
  annualGrossSalesInr: number; // e.g. ₹15,00,000
  sellerEntityType: SellerEntityType;
  hasSellerPanFurnished?: boolean;
}

export interface Section194oReport {
  annualGrossSalesInr: number;
  statutoryTdsRatePct: number; // 0.1% post Budget 2024 (or 5% without PAN)
  isExemptUnder5LakhThreshold: boolean;
  totalTdsDeductedByPlatformInr: number;
  netSellerPayoutInr: number;
  form26AsCreditCategory: string; // 194O Marketplace TDS
  sellerCashflowImpactAdvisory: string;
}

export const SEC_194O_INDIVIDUAL_EXEMPTION_THRESHOLD_INR = 500000;
export const SEC_194O_BUDGET_2024_RATE_PCT = 0.1; // Reduced to 0.1% effective Oct 1, 2024
export const SEC_206AA_NO_PAN_RATE_PCT = 5.0;

/**
 * Calculates Section 194-O E-Commerce Operator marketplace TDS (slashed to 0.1% in Budget 2024),
 * evaluating the ₹5,00,000 Individual/HUF exemption threshold and Form 26AS reconciliation.
 */
export function calculateSection194oEcomTds(input: Section194oInput): Section194oReport {
  const sales = Math.max(0, input.annualGrossSalesInr);
  const isIndiv = input.sellerEntityType === 'INDIVIDUAL_OR_HUF';
  const hasPan = input.hasSellerPanFurnished ?? true;

  // Individual/HUF selling <= ₹5 Lakhs with PAN is 100% exempt from 194-O TDS
  const isExempt = isIndiv && sales <= SEC_194O_INDIVIDUAL_EXEMPTION_THRESHOLD_INR && hasPan;

  if (isExempt) {
    return {
      annualGrossSalesInr: sales,
      statutoryTdsRatePct: 0,
      isExemptUnder5LakhThreshold: true,
      totalTdsDeductedByPlatformInr: 0,
      netSellerPayoutInr: sales,
      form26AsCreditCategory: 'Section 194O (Exempt <= ₹5 Lakhs)',
      sellerCashflowImpactAdvisory: `EXEMPT: Individual gross sales of ₹${sales.toLocaleString('en-IN')} are within the statutory ₹5,00,000 limit. E-commerce platform will deduct ₹0 TDS.`,
    };
  }

  const rate = hasPan ? SEC_194O_BUDGET_2024_RATE_PCT : SEC_206AA_NO_PAN_RATE_PCT;
  const tds = Math.round(sales * (rate / 100));
  const netPayout = sales - tds;

  return {
    annualGrossSalesInr: sales,
    statutoryTdsRatePct: rate,
    isExemptUnder5LakhThreshold: false,
    totalTdsDeductedByPlatformInr: tds,
    netSellerPayoutInr: netPayout,
    form26AsCreditCategory: 'Section 194O (Marketplace Sales Withholding)',
    sellerCashflowImpactAdvisory: `E-commerce marketplace will withhold ${rate}% TDS (₹${tds.toLocaleString('en-IN')}) from gross sales. This amount reflects in Form 26AS / AIS and is 100% claimable against income tax liability.`,
  };
}
