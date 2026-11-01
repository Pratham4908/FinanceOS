export interface ProjectedDayPoint {
  dayOfMonth: number;
  dateStr: string;
  projectedBalance: number;
  projectedSpend: number;
  isToday: boolean;
}

export interface CashFlowForecast {
  currentCash: number;
  daysRemaining: number;
  averageDailyBurn: number;
  safeToSpendDaily: number;
  upcomingScheduledBills: number;
  expectedIncome: number;
  projectedMonthEndBalance: number;
  trajectory: "surplus" | "balanced" | "deficit_risk";
  statusMessage: string;
  projectionPoints: ProjectedDayPoint[];
}

export function computeCashflowForecast(params: {
  currentCash: number;
  monthlyExpensesSoFar: number;
  dayOfMonth?: number;
  daysInMonth?: number;
  upcomingScheduledBills?: number;
  expectedIncome?: number;
  minimumReserve?: number;
}): CashFlowForecast {
  const now = new Date();
  const currentDay = params.dayOfMonth ?? now.getDate();
  const totalDays = params.daysInMonth ?? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, totalDays - currentDay);

  const averageDailyBurn = currentDay > 0
    ? Math.round(params.monthlyExpensesSoFar / currentDay)
    : 1200;

  const upcomingScheduledBills = params.upcomingScheduledBills ?? 8500;
  const expectedIncome = params.expectedIncome ?? 0;
  const minimumReserve = params.minimumReserve ?? 15000;

  // Forecast month end balance
  const projectedFutureExpenses = (averageDailyBurn * daysRemaining) + upcomingScheduledBills;
  const projectedMonthEndBalance = Math.round(
    params.currentCash + expectedIncome - projectedFutureExpenses
  );

  // Safe to spend daily limit (protecting minimum reserve)
  const availableLiquidity = Math.max(0, params.currentCash - upcomingScheduledBills - minimumReserve);
  const safeToSpendDaily = Math.max(0, Math.round(availableLiquidity / daysRemaining));

  let trajectory: CashFlowForecast["trajectory"] = "surplus";
  let statusMessage = "Smooth sailing: Healthy surplus projected for month-end.";

  if (projectedMonthEndBalance < 0) {
    trajectory = "deficit_risk";
    statusMessage = "Deficit Alert: At current burn, balance will dip negative before month-end.";
  } else if (projectedMonthEndBalance < minimumReserve) {
    trajectory = "balanced";
    statusMessage = "Tight runway: Projected balance will approach emergency reserve buffer.";
  }

  // Generate daily trajectory points
  const projectionPoints: ProjectedDayPoint[] = [];
  let runningBalance = params.currentCash;

  for (let d = currentDay; d <= totalDays; d++) {
    const isToday = d === currentDay;
    if (!isToday) {
      runningBalance = Math.max(0, runningBalance - averageDailyBurn);
    }
    projectionPoints.push({
      dayOfMonth: d,
      dateStr: `Day ${d}`,
      projectedBalance: Math.round(runningBalance),
      projectedSpend: isToday ? 0 : averageDailyBurn,
      isToday,
    });
  }

  return {
    currentCash: params.currentCash,
    daysRemaining,
    averageDailyBurn,
    safeToSpendDaily,
    upcomingScheduledBills,
    expectedIncome,
    projectedMonthEndBalance,
    trajectory,
    statusMessage,
    projectionPoints,
  };
}

