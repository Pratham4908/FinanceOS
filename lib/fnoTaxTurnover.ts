export interface FnoTradeItem {
  id: string;
  instrumentType: "futures" | "options";
  realizedProfitOrLossInr: number; // positive or negative
  sellPremiumReceivedInr?: number; // for options, premium received is added to turnover
}

export interface FnoTurnoverConfig {
  trades: FnoTradeItem[];
  otherBusinessTurnoverInr?: number;
  cashTransactionsPercentage?: number; // default < 5% for digital trades
}

export interface FnoAuditReport {
  totalAbsolutePnlInr: number;
  totalOptionsPremiumInr: number;
  totalStatutoryTurnoverInr: number; // ICAI Guidance Note on Tax Audit
  netRealizedTradingIncomeInr: number; // gross profit - gross loss
  taxAuditThresholdInr: number; // ₹10 Crores (digital) vs ₹1 Crore (cash)
  isSection44AbTaxAuditMandatory: boolean;
  businessClassification: "Non-Speculative Business Income";
  lossCarryForwardPeriodYears: number; // 8 years
  complianceVerdict: string;
}

export const TAX_AUDIT_LIMIT_DIGITAL = 100000000; // ₹10 Crores
export const TAX_AUDIT_LIMIT_CASH = 10000000; // ₹1 Crore

/**
 * Calculates F&O Statutory Turnover as per ICAI Guidelines and Section 44AB Audit Thresholds.
 */
export function calculateFnoTurnover(config: FnoTurnoverConfig): FnoAuditReport {
  let absPnlTotal = 0;
  let optionsPremiumTotal = 0;
  let netIncome = 0;

  for (const trade of config.trades) {
    const pnl = trade.realizedProfitOrLossInr;
    netIncome += pnl;
    absPnlTotal += Math.abs(pnl);

    if (trade.instrumentType === "options") {
      const prem = Math.max(0, trade.sellPremiumReceivedInr || 0);
      optionsPremiumTotal += prem;
    }
  }

  // ICAI formula: Turnover = Sum of Absolute PnL + Premium on Sale of Options
  const statutoryTurnover = absPnlTotal + optionsPremiumTotal + (config.otherBusinessTurnoverInr || 0);

  const cashPct = config.cashTransactionsPercentage ?? 0;
  const auditThreshold = cashPct <= 5 ? TAX_AUDIT_LIMIT_DIGITAL : TAX_AUDIT_LIMIT_CASH;
  const isAuditMandatory = statutoryTurnover > auditThreshold;

  return {
    totalAbsolutePnlInr: absPnlTotal,
    totalOptionsPremiumInr: optionsPremiumTotal,
    totalStatutoryTurnoverInr: statutoryTurnover,
    netRealizedTradingIncomeInr: netIncome,
    taxAuditThresholdInr: auditThreshold,
    isSection44AbTaxAuditMandatory: isAuditMandatory,
    businessClassification: "Non-Speculative Business Income",
    lossCarryForwardPeriodYears: 8,
    complianceVerdict: isAuditMandatory
      ? `Statutory turnover of ₹${(statutoryTurnover / 10000000).toFixed(2)} Cr exceeds ₹10 Cr threshold. Tax audit under Section 44AB by a CA is mandatory!`
      : `Statutory turnover of ₹${(statutoryTurnover / 100000).toFixed(1)} Lakhs is within the ₹10 Cr limit. No Section 44AB tax audit required.`,
  };
}

