export interface CbdcDenominationInventory {
  twoRupeesCount: number;
  fiveRupeesCount: number;
  tenRupeesCount: number;
  twentyRupeesCount: number;
  fiftyRupeesCount: number;
  oneHundredRupeesCount: number;
  twoHundredRupeesCount: number;
  fiveHundredRupeesCount: number;
}

export interface CbdcWalletReport {
  totalBalanceInr: number;
  totalTokensCount: number;
  denominationBreakdown: {
    denomination: number;
    count: number;
    subtotalInr: number;
  }[];
  merchantMdrFeeChargedInr: number; // ₹0 (legal tender sovereign fiat with zero MDR)
  offlinePaymentCapable: boolean;
  legalTenderStatus: string;
}

/**
 * Calculates RBI Digital Rupee (e₹ - CBDC) Token Breakdown and Fiat Sovereign Parity.
 */
export function calculateCbdcWallet(inventory: CbdcDenominationInventory): CbdcWalletReport {
  const denoms = [
    { value: 500, count: Math.max(0, inventory.fiveHundredRupeesCount || 0) },
    { value: 200, count: Math.max(0, inventory.twoHundredRupeesCount || 0) },
    { value: 100, count: Math.max(0, inventory.oneHundredRupeesCount || 0) },
    { value: 50, count: Math.max(0, inventory.fiftyRupeesCount || 0) },
    { value: 20, count: Math.max(0, inventory.twentyRupeesCount || 0) },
    { value: 10, count: Math.max(0, inventory.tenRupeesCount || 0) },
    { value: 5, count: Math.max(0, inventory.fiveRupeesCount || 0) },
    { value: 2, count: Math.max(0, inventory.twoRupeesCount || 0) },
  ];

  let totalBal = 0;
  let totalTokens = 0;
  const breakdown = denoms.map((d) => {
    const subtotal = d.value * d.count;
    totalBal += subtotal;
    totalTokens += d.count;
    return {
      denomination: d.value,
      count: d.count,
      subtotalInr: subtotal,
    };
  });

  return {
    totalBalanceInr: totalBal,
    totalTokensCount: totalTokens,
    denominationBreakdown: breakdown,
    merchantMdrFeeChargedInr: 0,
    offlinePaymentCapable: true,
    legalTenderStatus: "Sovereign legal tender issued directly by the Reserve Bank of India with 1:1 physical cash parity.",
  };
}

