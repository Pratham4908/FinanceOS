/**
 * Feature 309: Section 54EC Specified Bond Issuer Matrix (REC, PFC, NHAI, IRFC 5.25% Coupon Comparison)
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 54EC of the Income-tax Act, 1961.
 * - Eligible CPSE Issuers notified by Central Government:
 *   1) REC Limited (formerly Rural Electrification Corporation)
 *   2) Power Finance Corporation Limited (PFC)
 *   3) National Highways Authority of India (NHAI)
 *   4) Indian Railway Finance Corporation (IRFC)
 * - Standard Statutory Terms Across All 4 Issuers:
 *   - Coupon Rate: 5.25% p.a., payable annually (on 30th June, 31st July, or 15th October depending on issuer).
 *   - Rating: AAA (CRISIL / ICRA / CARE) backed by sovereign ownership.
 *   - Lock-in: Strictly 5 years from deemed date of allotment (non-transferable, cannot be pledged for loans).
 *   - Investment Ceiling: Maximum ₹50,00,000 (₹50 Lakhs) across all issuers combined during the financial year
 *     and subsequent financial year for capital gains arising from a transfer.
 *   - Investment Window: Must be subscribed within 6 months from the date of transfer of land or building.
 * - Tax Treatment:
 *   - Capital gains sheltered 100% up to investment amount.
 *   - Annual 5.25% coupon interest is fully taxable under 'Income from Other Sources'.
 *   - Redemption of principal at maturity (after 5 years) is 100% tax-free return of capital.
 */

export type Section54ecIssuerCode = "REC" | "PFC" | "NHAI" | "IRFC";

export interface IssuerProfile {
  issuerCode: Section54ecIssuerCode;
  fullName: string;
  creditRating: string;
  annualCouponRatePercent: number;
  couponPaymentFrequency: "ANNUAL";
  annualCouponPayoutMonth: string;
  modeOfApplication: "PHYSICAL_AND_ONLINE";
}

export interface Section54ecIssuerMatrixInput {
  totalInvestmentAmount: number; // Max ₹50 Lakhs combined
  selectedIssuer: Section54ecIssuerCode;
  monthsSinceTransferDate: number; // Must be <= 6 months
  taxpayerMarginalSlabPercent: number; // e.g. 30%
}

export interface Section54ecIssuerMatrixResult {
  isEligibleForSection54EC: boolean;
  issuerDetails: IssuerProfile;
  approvedInvestmentAmount: number;
  excessAboveFiftyLakhs: number;
  annualCouponInterestEarned: number;
  taxOnAnnualCoupon: number;
  netPostTaxAnnualCoupon: number;
  totalFiveYearCumulativeCoupon: number;
  totalPrincipalRedemptionAtYear5: number;
  isWithinSixMonthWindow: boolean;
  statutoryAdvisory: string[];
}

export const SEC_54EC_STATUTORY_MAX_CEILING = 5000000; // ₹50 Lakhs
export const SEC_54EC_COUPON_RATE = 5.25; // 5.25% p.a.

export const NOTIFIED_54EC_ISSUERS: Record<Section54ecIssuerCode, IssuerProfile> = {
  REC: {
    issuerCode: "REC",
    fullName: "REC Limited (Rural Electrification Corp)",
    creditRating: "CRISIL AAA / ICRA AAA / CARE AAA",
    annualCouponRatePercent: SEC_54EC_COUPON_RATE,
    couponPaymentFrequency: "ANNUAL",
    annualCouponPayoutMonth: "June 30th",
    modeOfApplication: "PHYSICAL_AND_ONLINE",
  },
  PFC: {
    issuerCode: "PFC",
    fullName: "Power Finance Corporation Limited",
    creditRating: "CRISIL AAA / ICRA AAA / CARE AAA",
    annualCouponRatePercent: SEC_54EC_COUPON_RATE,
    couponPaymentFrequency: "ANNUAL",
    annualCouponPayoutMonth: "July 31st",
    modeOfApplication: "PHYSICAL_AND_ONLINE",
  },
  NHAI: {
    issuerCode: "NHAI",
    fullName: "National Highways Authority of India",
    creditRating: "CRISIL AAA / CARE AAA",
    annualCouponRatePercent: SEC_54EC_COUPON_RATE,
    couponPaymentFrequency: "ANNUAL",
    annualCouponPayoutMonth: "October 15th",
    modeOfApplication: "PHYSICAL_AND_ONLINE",
  },
  IRFC: {
    issuerCode: "IRFC",
    fullName: "Indian Railway Finance Corporation",
    creditRating: "CRISIL AAA / ICRA AAA",
    annualCouponRatePercent: SEC_54EC_COUPON_RATE,
    couponPaymentFrequency: "ANNUAL",
    annualCouponPayoutMonth: "October 15th",
    modeOfApplication: "PHYSICAL_AND_ONLINE",
  },
};

export function evaluateSection54ecIssuerMatrix(
  input: Section54ecIssuerMatrixInput
): Section54ecIssuerMatrixResult {
  const { totalInvestmentAmount, selectedIssuer, monthsSinceTransferDate, taxpayerMarginalSlabPercent } =
    input;

  const issuer = NOTIFIED_54EC_ISSUERS[selectedIssuer] || NOTIFIED_54EC_ISSUERS.REC;
  const isWithinSixMonthWindow = monthsSinceTransferDate <= 6;

  const excess = Math.max(0, totalInvestmentAmount - SEC_54EC_STATUTORY_MAX_CEILING);
  const approved = Math.min(totalInvestmentAmount, SEC_54EC_STATUTORY_MAX_CEILING);

  const annualCoupon = Math.round((approved * (SEC_54EC_COUPON_RATE / 100)));
  const taxRateWithCess = taxpayerMarginalSlabPercent * 1.04;
  const taxOnCoupon = Math.round((annualCoupon * taxRateWithCess) / 100);
  const netCoupon = annualCoupon - taxOnCoupon;
  const total5YrCoupon = annualCoupon * 5;

  const isEligible = isWithinSixMonthWindow && approved > 0;

  const statutoryAdvisory: string[] = [];
  if (!isWithinSixMonthWindow) {
    statutoryAdvisory.push(
      `Disqualified: ${monthsSinceTransferDate} months elapsed since property transfer. Section 54EC strictly mandates investment within 6 months.`
    );
  } else {
    statutoryAdvisory.push(
      `Subscribed to ${issuer.fullName} (${issuer.creditRating}). Capital gains sheltered: ₹${approved.toLocaleString(
        "en-IN"
      )}.`
    );
    statutoryAdvisory.push(
      `Annual coupon of ₹${annualCoupon.toLocaleString("en-IN")} credited every year on ${
        issuer.annualCouponPayoutMonth
      }.`
    );
    statutoryAdvisory.push(
      "5-Year Statutory Lock-in: Bonds cannot be transferred, sold, or pledged as collateral for any loan."
    );
  }

  if (excess > 0) {
    statutoryAdvisory.push(
      `Excess amount of ₹${excess.toLocaleString(
        "en-IN"
      )} cannot claim Section 54EC exemption as the statutory limit across all CPSE issuers is ₹50 Lakhs.`
    );
  }

  return {
    isEligibleForSection54EC: isEligible,
    issuerDetails: issuer,
    approvedInvestmentAmount: approved,
    excessAboveFiftyLakhs: excess,
    annualCouponInterestEarned: annualCoupon,
    taxOnAnnualCoupon: taxOnCoupon,
    netPostTaxAnnualCoupon: netCoupon,
    totalFiveYearCumulativeCoupon: total5YrCoupon,
    totalPrincipalRedemptionAtYear5: approved,
    isWithinSixMonthWindow,
    statutoryAdvisory,
  };
}

