export interface SftTransactionItem {
  id: string;
  category:
    | "savings_bank_cash_deposit"
    | "current_account_cash_deposit"
    | "credit_card_cash_payment"
    | "credit_card_annual_spends"
    | "immovable_property"
    | "mutual_fund_investment"
    | "shares_debentures_bonds";
  amountInr: number;
  description: string;
}

export interface SftThresholdRule {
  category: SftTransactionItem["category"];
  label: string;
  reportingThresholdInr: number;
  regulatoryCode: string;
}

export const SFT_RULES: Record<SftTransactionItem["category"], SftThresholdRule> = {
  savings_bank_cash_deposit: {
    category: "savings_bank_cash_deposit",
    label: "Savings Account Cash Deposits / Withdrawals",
    reportingThresholdInr: 1000000, // ₹10 Lakhs
    regulatoryCode: "SFT-004",
  },
  current_account_cash_deposit: {
    category: "current_account_cash_deposit",
    label: "Current Account Cash Deposits / Withdrawals",
    reportingThresholdInr: 5000000, // ₹50 Lakhs
    regulatoryCode: "SFT-005",
  },
  credit_card_cash_payment: {
    category: "credit_card_cash_payment",
    label: "Credit Card Bill Paid in Cash",
    reportingThresholdInr: 100000, // ₹1 Lakh
    regulatoryCode: "SFT-006A",
  },
  credit_card_annual_spends: {
    category: "credit_card_annual_spends",
    label: "Credit Card Annual Settled Spends",
    reportingThresholdInr: 1000000, // ₹10 Lakhs
    regulatoryCode: "SFT-006B",
  },
  immovable_property: {
    category: "immovable_property",
    label: "Purchase or Sale of Real Estate Property",
    reportingThresholdInr: 3000000, // ₹30 Lakhs
    regulatoryCode: "SFT-012",
  },
  mutual_fund_investment: {
    category: "mutual_fund_investment",
    label: "Mutual Fund Lump-Sum / Units Purchase",
    reportingThresholdInr: 1000000, // ₹10 Lakhs
    regulatoryCode: "SFT-009",
  },
  shares_debentures_bonds: {
    category: "shares_debentures_bonds",
    label: "Direct Shares / Bonds Acquisitions",
    reportingThresholdInr: 1000000, // ₹10 Lakhs
    regulatoryCode: "SFT-010",
  },
};

export interface SftAlert {
  item: SftTransactionItem;
  rule: SftThresholdRule;
  isReportedToTaxDepartment: boolean;
  scrutinyRiskLevel: "Low" | "Medium" | "High";
  advice: string;
}

export interface SftReport {
  totalTransactionsAudited: number;
  flaggedSftCount: number;
  highestRiskLevel: "Safe" | "Low" | "Medium" | "High";
  alerts: SftAlert[];
  aisSummaryAdvice: string;
}

/**
 * Audits financial transactions against Income Tax SFT (Statement of Financial Transactions) Thresholds.
 */
export function auditSftTransactions(transactions: SftTransactionItem[]): SftReport {
  const alerts: SftAlert[] = [];
  let highestRisk: SftReport["highestRiskLevel"] = "Safe";

  for (const tx of transactions) {
    const rule = SFT_RULES[tx.category];
    if (!rule) continue;

    const isExceeded = tx.amountInr >= rule.reportingThresholdInr;
    if (isExceeded) {
      let risk: SftAlert["scrutinyRiskLevel"] = "Medium";
      if (tx.category === "credit_card_cash_payment" || tx.amountInr >= rule.reportingThresholdInr * 2) {
        risk = "High";
        highestRisk = "High";
      } else if (highestRisk !== "High") {
        highestRisk = "Medium";
      }

      alerts.push({
        item: tx,
        rule,
        isReportedToTaxDepartment: true,
        scrutinyRiskLevel: risk,
        advice: `Reported automatically under ${rule.regulatoryCode} to the Income Tax Department in Form 61A. Ensure this matches your Annual Information Statement (AIS) and ITR.`,
      });
    }
  }

  return {
    totalTransactionsAudited: transactions.length,
    flaggedSftCount: alerts.length,
    highestRiskLevel: highestRisk,
    alerts,
    aisSummaryAdvice:
      alerts.length > 0
        ? "One or more high-value transactions exceed statutory SFT thresholds. Review your AIS on the e-filing portal before filing ITR."
        : "All transactions are currently within safe non-reportable thresholds.",
  };
}

