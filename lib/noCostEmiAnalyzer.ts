export interface NoCostEmiConfig {
  itemOriginalPriceInr: number; // e.g. ₹80,000 iPhone
  tenureMonths: 3 | 6 | 9 | 12 | 18 | 24;
  bankInterestRatePct?: number; // e.g. 15.0% p.a. bank card rate
  bankProcessingFeeInr?: number; // e.g. ₹199
  foregoneUpfrontInstantDiscountInr?: number; // e.g. ₹4,000 instant card discount on full payment
  arbitrageYieldOnRetainedCashPct?: number; // e.g. 6.8% in Arbitrage/Liquid fund
}

export interface NoCostEmiReport {
  itemPriceInr: number;
  tenureMonths: number;
  nominalMonthlyEmiInr: number;
  merchantInterestDiscountInr: number;
  hiddenBankGstOnInterestInr: number; // 18% GST on interest
  bankProcessingFeeWithGstInr: number;
  foregoneUpfrontDiscountInr: number;
  totalHiddenOverheadInr: number;
  opportunityGainIfInvestingCapitalInr: number;
  netFinancialVerdict: {
    recommendation: "Pay Upfront in Full" | "Opt for No-Cost EMI";
    netFinancialDifferenceInr: number;
    explanation: string;
  };
}

/**
 * Calculates Hidden Cost of "No Cost EMI" (GST on interest + processing fee + lost upfront discounts).
 */
export function analyzeNoCostEmi(config: NoCostEmiConfig): NoCostEmiReport {
  const price = Math.max(1000, config.itemOriginalPriceInr);
  const months = config.tenureMonths;
  const annualBankRate = (config.bankInterestRatePct || 15.0) / 100;
  const monthlyBankRate = annualBankRate / 12;

  // Merchant provides an upfront discount equal to the total interest bank will charge
  // P_discounted = P / (1 + r*t) approximate, or exact amortization loan formula:
  const discountFactor =
    (monthlyBankRate * Math.pow(1 + monthlyBankRate, months)) /
    (Math.pow(1 + monthlyBankRate, months) - 1);
  const loanPrincipal = Math.round(price / (discountFactor * months));
  const merchantInterestDiscount = Math.max(0, price - loanPrincipal);

  // Bank charges 18% GST on the interest component every month!
  const totalInterestOverTenure = merchantInterestDiscount;
  const hiddenGstOnInterest = Math.round(totalInterestOverTenure * 0.18);

  const processingFee = config.bankProcessingFeeInr ?? 199;
  const feeWithGst = Math.round(processingFee * 1.18);

  const foregoneDiscount = config.foregoneUpfrontInstantDiscountInr || 0;

  const totalHiddenOverhead = hiddenGstOnInterest + feeWithGst + foregoneDiscount;

  // Opportunity gain: If user keeps cash and earns 6.8% in Liquid/Arbitrage Fund:
  const liquidMonthlyRate = ((config.arbitrageYieldOnRetainedCashPct || 6.8) / 100) / 12;
  // User holds decreasing balance as EMI is paid monthly
  let remainingCash = price;
  let opportunityGain = 0;
  const monthlyEmi = Math.round(price / months);
  for (let m = 0; m < months; m++) {
    opportunityGain += remainingCash * liquidMonthlyRate;
    remainingCash -= monthlyEmi;
  }
  opportunityGain = Math.round(opportunityGain);

  const netDiff = totalHiddenOverhead - opportunityGain;
  const shouldPayUpfront = netDiff > 0;

  return {
    itemPriceInr: price,
    tenureMonths: months,
    nominalMonthlyEmiInr: monthlyEmi,
    merchantInterestDiscountInr: merchantInterestDiscount,
    hiddenBankGstOnInterestInr: hiddenGstOnInterest,
    bankProcessingFeeWithGstInr: feeWithGst,
    foregoneUpfrontDiscountInr: foregoneDiscount,
    totalHiddenOverheadInr: totalHiddenOverhead,
    opportunityGainIfInvestingCapitalInr: opportunityGain,
    netFinancialVerdict: {
      recommendation: shouldPayUpfront ? "Pay Upfront in Full" : "Opt for No-Cost EMI",
      netFinancialDifferenceInr: Math.abs(netDiff),
      explanation: shouldPayUpfront
        ? `⚠️ 'No-Cost EMI' is a misnomer: You lose ₹${netDiff.toLocaleString("en-IN")} due to 18% GST on bank interest, processing fee, and lost upfront discounts.`
        : `Opting for EMI is mathematically superior by ₹${Math.abs(netDiff).toLocaleString("en-IN")} due to liquid fund yield.`,
    },
  };
}

