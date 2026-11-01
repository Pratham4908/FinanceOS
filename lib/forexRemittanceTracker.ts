export type SupportedCurrency = "USD" | "EUR" | "GBP" | "AED" | "CAD" | "AUD";

export interface RemittanceConfig {
  invoiceAmountForeignCurrency: number; // e.g. $5,000 USD
  currency: SupportedCurrency;
  interbankExchangeRateInr: number; // e.g. ₹84.20 / USD
  receivingChannel: "traditional_bank_swift" | "fintech_direct_wise_skydo";
  purposeCode?: string; // e.g. "P0802"
}

export interface ForexRemittanceReport {
  currency: SupportedCurrency;
  invoiceAmountForeign: number;
  interbankExchangeRateInr: number;
  realMarketValueInr: number;
  actualRealizedInr: number;
  forexMarkupLossInr: number;
  forexMarkupRatePct: number;
  fircFiraRequired: boolean;
  gstLutStatus: {
    isZeroRatedExport: boolean;
    lutApplicable: boolean;
    gstSavedInr: number; // 18% GST saved by filing LUT
  };
  purposeCodeDescription: string;
}

export const PURPOSE_CODES: Record<string, string> = {
  P0802: "Software consultancy, implementation and development services",
  P0803: "Data processing, hosting and computer related services",
  P1007: "Advertising, trade fair service and marketing research",
  P1006: "Business management, PR and administrative consulting",
  P0801: "Hardware consultancy and technical assistance",
};

/**
 * Calculates Foreign Inward Remittance (FIRC), Forex Markup Margins & GST LUT Exemption.
 */
export function calculateForexRemittance(config: RemittanceConfig): ForexRemittanceReport {
  const amount = Math.max(0, config.invoiceAmountForeignCurrency);
  const interbank = Math.max(1, config.interbankExchangeRateInr);
  const realValue = Math.round(amount * interbank);

  // Bank spreads: Traditional Indian Bank SWIFT takes ~2.0% markup + ₹500 SWIFT fee
  // Fintech (Wise/Skydo) takes ~0.4% flat markup
  const isTraditional = config.receivingChannel === "traditional_bank_swift";
  const spreadPct = isTraditional ? 0.021 : 0.004;
  const flatFee = isTraditional ? 600 : 0;

  const markupLoss = Math.round(realValue * spreadPct + flatFee);
  const actualRealized = Math.max(0, realValue - markupLoss);

  const code = config.purposeCode || "P0802";
  const purposeDesc = PURPOSE_CODES[code] || "Export of professional technical services";

  // Under Section 16(1) of IGST Act, export of services is Zero-Rated with valid LUT (Letter of Undertaking)
  // 18% GST would otherwise be ₹realValue * 0.18!
  const gstSaved = Math.round(realValue * 0.18);

  return {
    currency: config.currency,
    invoiceAmountForeign: amount,
    interbankExchangeRateInr: interbank,
    realMarketValueInr: realValue,
    actualRealizedInr: actualRealized,
    forexMarkupLossInr: markupLoss,
    forexMarkupRatePct: Number((spreadPct * 100).toFixed(2)),
    fircFiraRequired: true,
    gstLutStatus: {
      isZeroRatedExport: true,
      lutApplicable: true,
      gstSavedInr: gstSaved,
    },
    purposeCodeDescription: `${code} - ${purposeDesc}`,
  };
}

