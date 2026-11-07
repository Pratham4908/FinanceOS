/**
 * Feature 247: Sovereign Gold Bond (SGB) Deemed Dividend vs Accrued Interest ITR Disclosure Sentinel
 * Reference: Income Tax Return Filing Guidelines (ITR-1/2/3), Schedule OS, Schedule CG, Schedule EI.
 */

export interface SgbItrTransactionInput {
  totalCouponInterestReceivedInFy: number; // 2.5% p.a.
  capitalGainOnRbiRedemption: number; // Redeemed via RBI (5th to 8th year)
  capitalGainOnStockExchangeSale: number; // Sold on NSE/BSE
  stockExchangeHoldingPeriodMonths: number;
  taxpayerSlabRatePercent: number; // e.g. 30%
}

export interface SgbItrDisclosureResult {
  scheduleOsReporting: {
    scheduleName: "Schedule OS (Income from Other Sources)";
    fieldHeading: "Interest on Securities (Gross)";
    taxableAmount: number;
    taxRateDescription: string;
    taxLiabilityEstimate: number;
  };
  scheduleEiReporting: {
    scheduleName: "Schedule EI (Exempt Income)";
    fieldHeading: "Section 47(viic) Sovereign Gold Bond Redemption";
    exemptAmount: number;
    taxRateDescription: "0% (Completely Exempt for Resident Individuals)";
  };
  scheduleCgReporting: {
    scheduleName: "Schedule CG (Capital Gains)";
    fieldHeading: string;
    taxableGainAmount: number;
    applicableTaxRatePercent: number;
    taxLiabilityEstimate: number;
  };
  totalEstimatedTaxLiabilityOnSgb: number;
  complianceNoticeRiskPrevention: string;
}

export function generateSgbItrDisclosureGuidance(
  input: SgbItrTransactionInput
): SgbItrDisclosureResult {
  const {
    totalCouponInterestReceivedInFy,
    capitalGainOnRbiRedemption,
    capitalGainOnStockExchangeSale,
    stockExchangeHoldingPeriodMonths,
    taxpayerSlabRatePercent,
  } = input;

  // Schedule OS: Coupon interest
  const cessMultiplier = 1.04;
  const couponTaxRate = Number((taxpayerSlabRatePercent * cessMultiplier).toFixed(2));
  const couponTaxLiability = Math.round(totalCouponInterestReceivedInFy * (couponTaxRate / 100));

  // Schedule CG: Stock exchange secondary sale
  const isLtcg = stockExchangeHoldingPeriodMonths > 12;
  const cgTaxRate = isLtcg ? 12.5 : couponTaxRate;
  const cgTaxLiability = Math.round(capitalGainOnStockExchangeSale * (cgTaxRate / 100));

  const totalTax = couponTaxLiability + cgTaxLiability;

  return {
    scheduleOsReporting: {
      scheduleName: "Schedule OS (Income from Other Sources)",
      fieldHeading: "Interest on Securities (Gross)",
      taxableAmount: totalCouponInterestReceivedInFy,
      taxRateDescription: `Taxable at individual slab rate (${couponTaxRate}% incl. 4% cess)`,
      taxLiabilityEstimate: couponTaxLiability,
    },
    scheduleEiReporting: {
      scheduleName: "Schedule EI (Exempt Income)",
      fieldHeading: "Section 47(viic) Sovereign Gold Bond Redemption",
      exemptAmount: capitalGainOnRbiRedemption,
      taxRateDescription: "0% (Completely Exempt for Resident Individuals)",
    },
    scheduleCgReporting: {
      scheduleName: "Schedule CG (Capital Gains)",
      fieldHeading: isLtcg
        ? "Long-Term Capital Gains on Listed Bonds (Sec 112 @ 12.5%)"
        : "Short-Term Capital Gains (Slab Rate)",
      taxableGainAmount: capitalGainOnStockExchangeSale,
      applicableTaxRatePercent: cgTaxRate,
      taxLiabilityEstimate: cgTaxLiability,
    },
    totalEstimatedTaxLiabilityOnSgb: totalTax,
    complianceNoticeRiskPrevention:
      "DEFECTIVE RETURN WARNING: Never declare SGB 2.5% coupon interest in Schedule EI as exempt dividend! RBI does not deduct TDS on SGBs, but AIS / Form 26AS reports it. Misclassification triggers automatic Section 143(1)(a) tax demand notice from CPC Bengaluru.",
  };
}

