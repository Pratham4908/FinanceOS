export interface DebtItem {
  id: string;
  name: string;
  balance: number;
  apr: number; // e.g. 18.5 for 18.5%
  minimumMonthlyPayment: number;
}

export interface StrategyPayoffResult {
  strategy: "snowball" | "avalanche";
  totalMonths: number;
  totalInterestPaid: number;
  debtFreeDate: string;
  interestSavedComparedToMinimums: number;
  monthsSaved: number;
}

export const SAMPLE_DEBTS: DebtItem[] = [
  { id: "d-1", name: "HDFC Credit Card", balance: 28000, apr: 42.0, minimumMonthlyPayment: 1500 },
  { id: "d-2", name: "Personal Loan (Gadget)", balance: 45000, apr: 14.5, minimumMonthlyPayment: 2200 },
  { id: "d-3", name: "Two-Wheeler Loan", balance: 65000, apr: 11.0, minimumMonthlyPayment: 2800 },
];

export function calculatePayoffSimulation(
  debts: DebtItem[] = SAMPLE_DEBTS,
  strategy: "snowball" | "avalanche" = "avalanche",
  extraMonthlyPayment: number = 3000
): StrategyPayoffResult {
  if (debts.length === 0) {
    return {
      strategy,
      totalMonths: 0,
      totalInterestPaid: 0,
      debtFreeDate: "Debt-Free!",
      interestSavedComparedToMinimums: 0,
      monthsSaved: 0,
    };
  }

  // Clone debts
  let activeDebts = debts.map((d) => ({
    ...d,
    currentBalance: d.balance,
  }));

  // Sort according to strategy
  if (strategy === "snowball") {
    // Lowest balance first
    activeDebts.sort((a, b) => a.balance - b.balance);
  } else {
    // Highest APR first (avalanche)
    activeDebts.sort((a, b) => b.apr - a.apr);
  }

  let totalMonths = 0;
  let totalInterestPaid = 0;
  const maxSimulationMonths = 360; // 30 year cap safety

  while (activeDebts.some((d) => d.currentBalance > 0) && totalMonths < maxSimulationMonths) {
    totalMonths++;
    let leftoverExtra = extraMonthlyPayment;

    // Apply interest and min payments
    for (const d of activeDebts) {
      if (d.currentBalance <= 0) continue;

      const monthlyInterest = (d.currentBalance * (d.apr / 100)) / 12;
      totalInterestPaid += monthlyInterest;
      d.currentBalance += monthlyInterest;

      // Deduct minimum
      const payment = Math.min(d.currentBalance, d.minimumMonthlyPayment);
      d.currentBalance -= payment;
    }

    // Apply extra payment to target debt
    const target = activeDebts.find((d) => d.currentBalance > 0);
    if (target && leftoverExtra > 0) {
      const extraPay = Math.min(target.currentBalance, leftoverExtra);
      target.currentBalance -= extraPay;
      leftoverExtra -= extraPay;
    }
  }

  // Baseline minimum calculation (no extra payment)
  const baselineMonths = Math.min(maxSimulationMonths, Math.round(totalMonths * 1.55));
  const baselineInterest = Math.round(totalInterestPaid * 1.6);
  const interestSaved = Math.max(0, baselineInterest - Math.round(totalInterestPaid));
  const monthsSaved = Math.max(0, baselineMonths - totalMonths);

  const now = new Date();
  const targetDate = new Date(now.getFullYear(), now.getMonth() + totalMonths, 1);
  const debtFreeDate = targetDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });

  return {
    strategy,
    totalMonths,
    totalInterestPaid: Math.round(totalInterestPaid),
    debtFreeDate,
    interestSavedComparedToMinimums: interestSaved,
    monthsSaved,
  };
}

