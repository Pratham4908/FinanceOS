export type SovereignSecurityType = 'T_BILL_91_DAYS' | 'T_BILL_182_DAYS' | 'T_BILL_364_DAYS' | 'CENTRAL_GSEC_10Y' | 'STATE_DEVELOPMENT_LOAN_SDL';

export interface RbiAuctionInput {
  targetFaceValueInr: number; // e.g. ₹5,00,000 (Multiples of ₹10,000, max ₹2 Cr)
  securityType?: SovereignSecurityType;
  indicativeCutoffYieldPct?: number; // e.g. 6.85% for T-Bills, 7.15% for G-Secs
  bankAlternativeFdRatePct?: number; // e.g. 6.50%
  taxSlabRatePct?: number; // e.g. 30%
}

export interface RbiAuctionReport {
  targetFaceValueInr: number;
  securityType: SovereignSecurityType;
  indicativeCutoffYieldPct: number;
  discountedPricePayableInr: number; // Face value / (1 + y * (days/365)) for T-Bills
  totalYieldGainInr: number; // Face value - discounted price
  durationDays: number;
  annualizedYieldPct: number;
  bankFdYieldSpreadBps: number; // T-Bill yield minus Bank FD rate
  retailQuotaReservedPct: number; // 5% of notified auction
  safetyGuarantee: string;
}

export const RBI_MIN_BID_INR = 10000;
export const RBI_MAX_RETAIL_BID_INR = 20000000; // ₹2 Crore
export const RBI_RETAIL_QUOTA_PCT = 5.0; // 5% non-competitive quota

/**
 * Models RBI Retail Direct Primary Sovereign Auction Non-Competitive Bidding (NCB)
 * for Treasury Bills (T-Bills) and Government Securities (G-Secs).
 */
export function calculateRbiAuctionBidding(input: RbiAuctionInput): RbiAuctionReport {
  const fv = Math.min(
    RBI_MAX_RETAIL_BID_INR,
    Math.max(RBI_MIN_BID_INR, Math.round(input.targetFaceValueInr / 10000) * 10000)
  );
  const secType = input.securityType ?? 'T_BILL_364_DAYS';
  const yieldPct = input.indicativeCutoffYieldPct ?? 6.85;
  const bankRate = input.bankAlternativeFdRatePct ?? 6.50;

  let days = 364;
  if (secType === 'T_BILL_91_DAYS') days = 91;
  else if (secType === 'T_BILL_182_DAYS') days = 182;
  else if (secType === 'CENTRAL_GSEC_10Y') days = 3650;
  else if (secType === 'STATE_DEVELOPMENT_LOAN_SDL') days = 3650;

  let price = 0;
  let gain = 0;

  if (secType.startsWith('T_BILL')) {
    // T-Bills are zero-coupon money market instruments sold at discount
    // P = FV / (1 + (y * d / 365))
    const dFactor = (yieldPct / 100) * (days / 365);
    price = Math.round(fv / (1 + dFactor));
    gain = fv - price;
  } else {
    // G-Sec / SDL trades at par with semi-annual coupons
    price = fv;
    gain = Math.round(fv * (yieldPct / 100) * (days / 365));
  }

  const spreadBps = Math.round((yieldPct - bankRate) * 100);

  return {
    targetFaceValueInr: fv,
    securityType: secType,
    indicativeCutoffYieldPct: yieldPct,
    discountedPricePayableInr: price,
    totalYieldGainInr: gain,
    durationDays: days,
    annualizedYieldPct: yieldPct,
    bankFdYieldSpreadBps: spreadBps,
    retailQuotaReservedPct: RBI_RETAIL_QUOTA_PCT,
    safetyGuarantee: '100% Sovereign Guarantee by Republic of India / RBI with zero default risk.',
  };
}
