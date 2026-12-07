import {Transaction} from "./types";

export type UnusedBudgetAction = "carry_over" | "transfer_to_savings";

export type Budget={
  id:string;
  category:string;
  monthlyLimit:number;
  rollover:boolean;
  unusedAction?:UnusedBudgetAction;
};

export type BudgetSurplusLine = { category: string; unspentAmount: number };

const CATEGORY_ALIAS_MAP: Record<string, string> = {
  food: "food",
  "food & dining": "food",
  groceries: "food",
  bills: "bills",
  "bills & utilities": "bills",
  healthcare: "healthcare",
  health: "healthcare",
};

export function normalizeBudgetCategoryKey(category: string): string {
  const cleaned = (category || "").trim().toLocaleLowerCase();
  return CATEGORY_ALIAS_MAP[cleaned] || cleaned;
}

export function spendingForBudgetCategory(
  spending: Record<string, number>,
  budgetCategory: string
): number {
  const targetKey = normalizeBudgetCategoryKey(budgetCategory);
  if (!targetKey) return 0;
  let total = 0;
  for (const [key, amount] of Object.entries(spending)) {
    if (normalizeBudgetCategoryKey(key) === targetKey) {
      total += amount;
    }
  }
  return total;
}

/** Returns only the amount assigned to savings; carry-forward budgets never enter this transfer. */
export function calculateSavingsSweepBreakdown(
  budgets: Budget[],
  transactions: Transaction[],
  monthDate: Date,
  availableAmount = Number.POSITIVE_INFINITY
): BudgetSurplusLine[] {
  let remaining = Math.max(0, availableAmount);
  if (!Number.isFinite(remaining) && remaining !== Number.POSITIVE_INFINITY) return [];
  if (remaining <= 0) return [];

  const spending = spendingByCategory(transactions, monthDate);
  const breakdown: BudgetSurplusLine[] = [];

  for (const budget of budgets) {
    const carriesForward =
      budget.unusedAction === "carry_over" ||
      (budget.rollover && budget.unusedAction !== "transfer_to_savings");
    if (carriesForward) continue;

    const surplus = Math.max(0, budget.monthlyLimit - spendingForBudgetCategory(spending, budget.category));
    const transferAmount = Math.min(surplus, remaining);
    if (transferAmount > 0) {
      breakdown.push({ category: budget.category, unspentAmount: transferAmount });
      remaining -= transferAmount;
    }
    if (remaining <= 0) break;
  }

  return breakdown;
}

export type BudgetStatus={
  spent:number;
  remaining:number;
  percent:number;
  over:boolean;
  daysElapsed:number;
  daysRemaining:number;
  expectedByToday:number;
  pacePercent:number;
  projectedSpend:number;
  projectedRemaining:number;
  forecast:"safe"|"watch"|"over";
  carryOverAmount?:number;
  effectiveLimit?:number;
};

function monthBounds(month=new Date()){
  const start=new Date(
    month.getFullYear(),
    month.getMonth(),
    1
  );

  const end=new Date(
    month.getFullYear(),
    month.getMonth()+1,
    0
  );

  return {start,end};
}

export function spendingByCategory(
  transactions:Transaction[],
  month=new Date()
){
  const y=month.getFullYear();
  const m=month.getMonth();

  return transactions
    .filter(t=>{
      const d=new Date(t.date);

      return (
        d.getFullYear()===y &&
        d.getMonth()===m &&
        (t.type==="expense"||t.type==="fee")
      );
    })
    .reduce<Record<string,number>>(
      (o,t)=>{
        o[t.category]=(o[t.category]||0)+t.amount;
        return o;
      },
      {}
    );
}

/** Adds spending only for categories that have a budget in the selected month. */
export function spendingWithinBudgets(
  budgets: Budget[],
  transactions: Transaction[],
  month = new Date()
): number {
  const includedCategories = new Set(
    budgets
      .map((budget) => normalizeBudgetCategoryKey(budget.category))
      .filter(Boolean)
  );
  if (includedCategories.size === 0) return 0;

  return Object.entries(spendingByCategory(transactions, month)).reduce(
    (total, [category, amount]) =>
      includedCategories.has(normalizeBudgetCategoryKey(category))
        ? total + amount
        : total,
    0
  );
}

export function budgetStatus(
  budget:Budget,
  transactions:Transaction[],
  month=new Date()
):BudgetStatus{

  const {start,end}=monthBounds(month);

  const daysInMonth=end.getDate();

  const isCurrentMonth=
    month.getFullYear()===new Date().getFullYear() &&
    month.getMonth()===new Date().getMonth();

  const today=isCurrentMonth
    ? new Date().getDate()
    : daysInMonth;

  const daysElapsed=Math.max(1,Math.min(today,daysInMonth));
  const daysRemaining=Math.max(0,daysInMonth-daysElapsed);

  // Calculate previous month's surplus if rollover / carry_over is enabled
  const isCarryOver = budget.unusedAction === "carry_over" || (budget.rollover && budget.unusedAction !== "transfer_to_savings");
  let carryOverAmount = 0;
  if (isCarryOver) {
    const prevMonth = new Date(month.getFullYear(), month.getMonth() - 1, 1);
    const prevSpending = spendingByCategory(transactions, prevMonth);
    const prevSpent = spendingForBudgetCategory(prevSpending, budget.category);
    carryOverAmount = Math.max(0, budget.monthlyLimit - prevSpent);
  }

  const effectiveLimit = budget.monthlyLimit + carryOverAmount;

  const spent=
    spendingForBudgetCategory(
      spendingByCategory(
        transactions,
        month
      ),
      budget.category
    );

  const remaining=
    effectiveLimit-spent;

  const percent=
    effectiveLimit>0
      ? Math.min(
          100,
          spent/effectiveLimit*100
        )
      : 0;

  const expectedByToday=
    effectiveLimit*
    (daysElapsed/daysInMonth);

  const pacePercent=
    expectedByToday>0
      ? spent/expectedByToday*100
      : 0;

  const dailySpend=
    spent/daysElapsed;

  const projectedSpend=
    isCurrentMonth
      ? dailySpend*daysInMonth
      : spent;

  const projectedRemaining=
    effectiveLimit-projectedSpend;

  let forecast:BudgetStatus["forecast"]="safe";

  if(
    projectedSpend>effectiveLimit ||
    remaining<0
  ){
    forecast="over";
  }else if(
    pacePercent>=90 ||
    projectedSpend>=effectiveLimit*0.9
  ){
    forecast="watch";
  }

  return {
    spent,
    remaining,
    percent,
    over:remaining<0,
    daysElapsed,
    daysRemaining,
    expectedByToday,
    pacePercent,
    projectedSpend,
    projectedRemaining,
    forecast,
    carryOverAmount,
    effectiveLimit
  };
}

export function budgetForecastMessage(
  status:BudgetStatus
){

  if(status.forecast==="over"){
    return `At the current pace, spending may reach ${Math.round(status.projectedSpend)} this month.`;
  }

  if(status.forecast==="watch"){
    return `Spending is running close to the monthly budget pace.`;
  }

  return `Spending is currently within a healthy pace.`;
}
