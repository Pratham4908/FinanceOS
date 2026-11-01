export type RoundUpTier = 10 | 50 | 100;

export interface RoundUpItem {
  id: string;
  merchant: string;
  originalAmount: number;
  roundedAmount: number;
  spareChange: number;
  date: string;
}

export interface RoundUpVaultSummary {
  tier: RoundUpTier;
  totalTransactionsCount: number;
  accumulatedSpareChange: number;
  projected5YearGrowth: number;
  projected10YearGrowth: number;
  recentRoundUps: RoundUpItem[];
}

export function calculateSingleRoundUp(amount: number, tier: RoundUpTier): number {
  if (amount <= 0) return 0;
  const remainder = amount % tier;
  if (remainder === 0) return 0; // exact match
  return Math.round((tier - remainder) * 100) / 100;
}

export function calculateCompoundGrowth(
  monthlyDeposit: number,
  annualInterestRate: number = 0.12,
  years: number = 5
): number {
  if (monthlyDeposit <= 0) return 0;
  const monthlyRate = annualInterestRate / 12;
  const totalMonths = years * 12;

  // Future value of a monthly compounding annuity: P * ((1 + r)^n - 1) / r * (1 + r)
  const fv = monthlyDeposit * (((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate));
  return Math.round(fv);
}

export function computeRoundUpVault(
  transactions: Array<{ id: string; merchant?: string; category?: string; amount: number; type: string; date: string }>,
  tier: RoundUpTier = 50
): RoundUpVaultSummary {
  const expenseTxs = transactions.filter((t) => t.type === "expense");

  let totalSpareChange = 0;
  const roundUps: RoundUpItem[] = [];

  for (const t of expenseTxs) {
    const spare = calculateSingleRoundUp(t.amount, tier);
    if (spare > 0) {
      totalSpareChange += spare;
      if (roundUps.length < 8) {
        roundUps.push({
          id: t.id,
          merchant: t.merchant || t.category || "General Expense",
          originalAmount: t.amount,
          roundedAmount: t.amount + spare,
          spareChange: spare,
          date: t.date,
        });
      }
    }
  }

  // Base simulation for default display if transaction history is empty
  const effectiveMonthlyChange = totalSpareChange > 0 ? totalSpareChange : 1480;

  const projected5YearGrowth = calculateCompoundGrowth(effectiveMonthlyChange, 0.12, 5);
  const projected10YearGrowth = calculateCompoundGrowth(effectiveMonthlyChange, 0.12, 10);

  return {
    tier,
    totalTransactionsCount: expenseTxs.length,
    accumulatedSpareChange: Math.round(totalSpareChange),
    projected5YearGrowth,
    projected10YearGrowth,
    recentRoundUps: roundUps,
  };
}

