/**
 * Feature 278: Sovereign Gold Bond (SGB) Semi-Annual Coupon 2.5% Bank Credit & Section 193 TDS Exemption Sentinel
 * Reference: Section 193 Proviso (iv) of Income Tax Act 1961, RBI Master Direction - Sovereign Gold Bond Scheme.
 */

export interface SgbCouponInput {
  nominalIssuePricePerGram: number; // e.g. ₹5,000 (issue price, NOT current market price!)
  totalGramsHeld: number; // e.g. 100 grams
  annualCouponRatePercent?: number; // 2.50% p.a.
  investorTaxSlabPercent?: number; // e.g. 30%
}

export interface SgbCouponResult {
  nominalTotalInvestmentValue: number;
  semiAnnualCouponRatePercent: number; // 1.25%
  semiAnnualGrossCreditAmount: number; // Paid every 6 months
  annualTotalGrossCreditAmount: number;
  statutoryTdsRatePercent: number; // 0% under Section 193 Proviso (iv)
  tdsDeductedAtSource: number; // Always ₹0
  netBankCreditReceived: number;
  isTaxableInHandsOfInvestor: boolean; // Yes, under Other Sources
  estimatedTaxPayableByInvestor: number;
  complianceReportingSchedule: string;
  complianceGuidance: string;
}

export function calculateSgbCouponRules(input: SgbCouponInput): SgbCouponResult {
  const {
    nominalIssuePricePerGram,
    totalGramsHeld,
    annualCouponRatePercent = 2.5,
    investorTaxSlabPercent = 30,
  } = input;

  // Coupon is strictly calculated on initial nominal subscription price, not current market gold price
  const nominalTotal = nominalIssuePricePerGram * totalGramsHeld;
  const annualGross = Math.round((nominalTotal * annualCouponRatePercent) / 100);
  const semiAnnualGross = Math.round(annualGross / 2);

  // Section 193 Proviso (iv) exempts SGB from TDS completely
  const tdsDeducted = 0;
  const netCredit = annualGross;

  // Taxable under Income from Other Sources
  const taxPayable = Math.round((annualGross * investorTaxSlabPercent * 1.04) / 100); // with cess

  return {
    nominalTotalInvestmentValue: nominalTotal,
    semiAnnualCouponRatePercent: annualCouponRatePercent / 2,
    semiAnnualGrossCreditAmount: semiAnnualGross,
    annualTotalGrossCreditAmount: annualGross,
    statutoryTdsRatePercent: 0,
    tdsDeductedAtSource: tdsDeducted,
    netBankCreditReceived: netCredit,
    isTaxableInHandsOfInvestor: true,
    estimatedTaxPayableByInvestor: taxPayable,
    complianceReportingSchedule: 'Schedule OS - Income from Other Sources (Interest on Securities)',
    complianceGuidance: `Section 193 Proviso (iv) Statutory Immunity: Full ₹${semiAnnualGross.toLocaleString()} semi-annual coupon (₹${annualGross.toLocaleString()} annual) credited directly via ECS with ZERO TDS. Disclose under Schedule OS in ITR to avoid automated mismatch notices.`,
  };
}

