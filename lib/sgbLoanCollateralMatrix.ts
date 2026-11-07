/**
 * Feature 214: Sovereign Gold Bond Loan Collateral (LTV & RBI Haircut Matrix)
 * Reference: RBI Master Direction - Priority Sector Lending / Gold Loan Guidelines & SGB Scheme.
 */

export interface SgbLoanCollateralInput {
  unitsGrams: number;
  prevailingIbjaGoldPricePerGram: number; // e.g. ₹7,650
  issuePricePerGram: number; // e.g. ₹4,777
  requestedLoanAmount: number;
  borrowerCreditScore?: number; // CIBIL score
  lenderType: "SCHEDULED_COMMERCIAL_BANK" | "REGIONAL_RURAL_BANK" | "NBFC";
  haircutOrMarginPct?: number; // RBI standard 25% margin (75% LTV)
}

export interface SgbLoanCollateralResult {
  isLoanApproved: boolean;
  totalCollateralMarketValue: number;
  regulatoryMaxLtvPercent: number; // 75% LTV cap mandated by RBI
  maximumSanctionableLoan: number;
  sanctionedLoanAmount: number;
  unutilizedPledgeBuffer: number;
  annualSovereignCouponPreserved: number; // 2.5% coupon paid directly to borrower!
  depositoryLienStatus: "LIEN_MARKED_NSDL_CDSL_OR_EKUBER";
  lenderAdvisory: string;
}

export function evaluateSgbLoanCollateral(input: SgbLoanCollateralInput): SgbLoanCollateralResult {
  const {
    unitsGrams,
    prevailingIbjaGoldPricePerGram,
    issuePricePerGram,
    requestedLoanAmount,
    haircutOrMarginPct = 25,
  } = input;

  // Collateral market value based on current gold spot price:
  const totalMarketVal = Math.round(unitsGrams * prevailingIbjaGoldPricePerGram);

  // RBI regulatory LTV cap for gold loan advances is 75% (margin 25%):
  const maxLtvPct = 100 - haircutOrMarginPct;
  const maxSanctionable = Math.round((totalMarketVal * maxLtvPct) / 100);

  const isApproved = requestedLoanAmount <= maxSanctionable;
  const sanctionedAmount = isApproved ? requestedLoanAmount : maxSanctionable;
  const unutilizedBuffer = Math.max(0, maxSanctionable - sanctionedAmount);

  // Sovereign coupon privilege: Under RBI guidelines, while SGB is pledged as security,
  // the sovereign interest (2.5% p.a. on issue price) continues to be paid into the BORROWER's bank account!
  const annualCouponPreserved = Math.round(unitsGrams * issuePricePerGram * 0.025);

  return {
    isLoanApproved: isApproved,
    totalCollateralMarketValue: totalMarketVal,
    regulatoryMaxLtvPercent: maxLtvPct,
    maximumSanctionableLoan: maxSanctionable,
    sanctionedLoanAmount: sanctionedAmount,
    unutilizedPledgeBuffer: unutilizedBuffer,
    annualSovereignCouponPreserved: annualCouponPreserved,
    depositoryLienStatus: "LIEN_MARKED_NSDL_CDSL_OR_EKUBER",
    lenderAdvisory: isApproved
      ? `Collateral pledge approved! ₹${sanctionedAmount.toLocaleString()} sanctioned at ${maxLtvPct}% LTV against ${unitsGrams}g SGB. Sovereign 2.5% coupon (₹${annualCouponPreserved.toLocaleString()}/yr) remains actively credited to your bank account during loan tenor.`
      : `Loan capped at RBI 75% LTV limit (₹${maxSanctionable.toLocaleString()}). Requested amount exceeds maximum borrowing capacity against collateral.`,
  };
}

