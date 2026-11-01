export type GoldFormat = "physical_gold" | "digital_gold" | "gold_etf" | "sgb";

export interface GoldFormatMetric {
  format: GoldFormat;
  displayName: string;
  gstRatePct: number; // 3% on physical/digital, 0% on ETF/SGB
  makingChargesOrSpreadPct: number; // 12% on physical jewelry, 4% on digital, 0.4% on ETF, 0% on SGB
  annualInterestCouponPct: number; // 2.5% on SGB, 0% on others
  capitalGainsTaxOnMaturity: string; // "100% Tax-Free (Sec 47(viic))" for SGB
  liquidity: string;
  storageSafety: string;
  projectedEndingWealthInr: number;
}

export interface GoldComparisonReport {
  investmentAmountInr: number;
  tenureYears: number;
  projectedGoldAppreciationCagrPct: number; // e.g. 9.0% historical CAGR
  formats: GoldFormatMetric[];
  sgbAlphaOverPhysicalInr: number;
  bestFormatVerdict: string;
}

/**
 * Calculates Physical Gold vs Digital Gold vs Gold ETF vs Sovereign Gold Bond 4-Way Compass.
 */
export function calculateGoldFormatComparison(
  investmentAmount: number,
  years = 8,
  goldCagrPct = 9.0
): GoldComparisonReport {
  const principal = Math.max(1000, investmentAmount);
  const tenure = Math.max(1, years);
  const cagr = goldCagrPct / 100;
  const grossGrowthMultiplier = Math.pow(1 + cagr, tenure);

  // 1. Physical Gold:
  // Upfront drag: 3% GST + 12% making charge/loss = 15% upfront friction
  const physicalInvested = principal * (1 - 0.15);
  const physicalEnding = Math.round(physicalInvested * grossGrowthMultiplier);

  // 2. Digital Gold:
  // Upfront drag: 3% GST + 4% buy-sell spread = 7% friction
  const digitalInvested = principal * (1 - 0.07);
  const digitalEnding = Math.round(digitalInvested * grossGrowthMultiplier);

  // 3. Gold ETF:
  // 0% GST, 0.1% brokerage, 0.5% annual expense ratio drag
  const etfNetGrowthMultiplier = Math.pow(1 + cagr - 0.005, tenure);
  const etfEnding = Math.round(principal * 0.999 * etfNetGrowthMultiplier);

  // 4. Sovereign Gold Bond (SGB):
  // 0% GST, 0% making charges. 100% principal compounds at gold CAGR.
  // Plus 2.50% annual coupon paid out: principal * 2.5% * tenure
  const sgbGoldEnding = Math.round(principal * grossGrowthMultiplier);
  const sgbCouponsTotal = Math.round(principal * 0.025 * tenure);
  const sgbTotalEnding = sgbGoldEnding + sgbCouponsTotal;

  const formats: GoldFormatMetric[] = [
    {
      format: "physical_gold",
      displayName: "Physical Gold Jewelry",
      gstRatePct: 3.0,
      makingChargesOrSpreadPct: 12.0,
      annualInterestCouponPct: 0.0,
      capitalGainsTaxOnMaturity: "12.5% LTCG + 3% GST lost",
      liquidity: "Local Jeweler (Melting Deduction)",
      storageSafety: "Bank Locker (Annual Fee)",
      projectedEndingWealthInr: physicalEnding,
    },
    {
      format: "digital_gold",
      displayName: "Digital Gold (Apps)",
      gstRatePct: 3.0,
      makingChargesOrSpreadPct: 4.0,
      annualInterestCouponPct: 0.0,
      capitalGainsTaxOnMaturity: "Slab Rate (Non-SEBI Regulated)",
      liquidity: "App Instant Buyback",
      storageSafety: "Third-party Trustee Vault",
      projectedEndingWealthInr: digitalEnding,
    },
    {
      format: "gold_etf",
      displayName: "Gold ETF / Mutual Fund",
      gstRatePct: 0.0,
      makingChargesOrSpreadPct: 0.5,
      annualInterestCouponPct: 0.0,
      capitalGainsTaxOnMaturity: "12.5% LTCG (SEBI Regulated)",
      liquidity: "Instant (NSE/BSE Demat)",
      storageSafety: "Demat Electronic Format",
      projectedEndingWealthInr: etfEnding,
    },
    {
      format: "sgb",
      displayName: "Sovereign Gold Bond (SGB)",
      gstRatePct: 0.0,
      makingChargesOrSpreadPct: 0.0,
      annualInterestCouponPct: 2.5,
      capitalGainsTaxOnMaturity: "100% Tax-Free (Sec 47(viic))",
      liquidity: "RBI 8-Yr Maturity / Secondary Market",
      storageSafety: "RBI Sovereign Guarantee",
      projectedEndingWealthInr: sgbTotalEnding,
    },
  ];

  const sgbAlpha = Math.max(0, sgbTotalEnding - physicalEnding);

  return {
    investmentAmountInr: principal,
    tenureYears: tenure,
    projectedGoldAppreciationCagrPct: goldCagrPct,
    formats,
    sgbAlphaOverPhysicalInr: sgbAlpha,
    bestFormatVerdict: `👑 SGB is Undisputed Winner: Delivers ₹${sgbAlpha.toLocaleString("en-IN")} extra wealth over physical gold (+2.5% coupon + 100% tax exemption).`,
  };
}

