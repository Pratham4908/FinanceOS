export interface DccDefenseInput {
  transactionAmountForeignCurrency: number; // e.g. 1,000 USD
  baseInterbankExchangeRateInr: number; // e.g. ₹84.00 per USD
  merchantDccMarkupPct?: number; // e.g. 5.5% applied by foreign merchant POS
  indianBankDccFeePct?: number; // e.g. 1.0% + 18% GST charged by bank for INR at foreign merchant
  cardStandardForexMarkupPct?: number; // e.g. 2.0% (or 0% for zero forex cards)
  gstOnForexPct?: number; // 18%
}

export interface DccDefenseReport {
  foreignCurrencyAmount: number;
  trueInterbankCostInr: number;
  dccTotalCostInr: number;
  localCurrencyTotalCostInr: number;
  directDccLossInr: number; // Money wasted by choosing INR at POS
  percentageRipOffPct: number;
  recommendation: string;
}

export const DEFAULT_MERCHANT_DCC_MARKUP_PCT = 5.5;
export const DEFAULT_BANK_DCC_FEE_PCT = 1.0;
export const DEFAULT_CARD_FOREX_MARKUP_PCT = 2.0;

/**
 * Calculates Dynamic Currency Conversion (DCC) markup rip-offs and
 * demonstrates monetary savings from always billing in destination local currency.
 */
export function calculateDccDefense(input: DccDefenseInput): DccDefenseReport {
  const foreignAmount = Math.max(1, input.transactionAmountForeignCurrency);
  const interbankRate = Math.max(1, input.baseInterbankExchangeRateInr);
  const baseCost = foreignAmount * interbankRate;

  // Path A: Choosing DCC (Billing in INR)
  // 1. Merchant applies DCC conversion markup (typically 4% to 7%)
  const merchantDccRate = (input.merchantDccMarkupPct ?? DEFAULT_MERCHANT_DCC_MARKUP_PCT) / 100;
  const merchantBilledInr = baseCost * (1 + merchantDccRate);

  // 2. Indian banks levy 1% + 18% GST on INR transactions at foreign acquirers
  const bankDccRate = (input.indianBankDccFeePct ?? DEFAULT_BANK_DCC_FEE_PCT) / 100;
  const bankDccFee = merchantBilledInr * bankDccRate * 1.18;
  const totalDccCost = Math.round(merchantBilledInr + bankDccFee);

  // Path B: Choosing Local Currency (e.g. USD/EUR)
  // Standard card forex markup (e.g. 2%) + 18% GST on forex markup
  const forexMarkupRate = (input.cardStandardForexMarkupPct ?? DEFAULT_CARD_FOREX_MARKUP_PCT) / 100;
  const forexFee = baseCost * forexMarkupRate * 1.18;
  const totalLocalCurrencyCost = Math.round(baseCost + forexFee);

  const lossInr = Math.max(0, totalDccCost - totalLocalCurrencyCost);
  const ripOffPct = Number(((lossInr / totalLocalCurrencyCost) * 100).toFixed(2));

  return {
    foreignCurrencyAmount: foreignAmount,
    trueInterbankCostInr: Math.round(baseCost),
    dccTotalCostInr: totalDccCost,
    localCurrencyTotalCostInr: totalLocalCurrencyCost,
    directDccLossInr: lossInr,
    percentageRipOffPct: ripOffPct,
    recommendation: `ALWAYS PAY IN LOCAL CURRENCY! Choosing INR at POS costs ₹${totalDccCost.toLocaleString('en-IN')} vs ₹${totalLocalCurrencyCost.toLocaleString('en-IN')}, bleeding an extra ₹${lossInr.toLocaleString('en-IN')} (+${ripOffPct}% penalty) to hidden markups.`,
  };
}

