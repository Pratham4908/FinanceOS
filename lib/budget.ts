import {Transaction} from "./types";

export type Budget={
  id:string;
  category:string;
  monthlyLimit:number;
  rollover:boolean;
};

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

  const spent=
    spendingByCategory(
      transactions,
      month
    )[budget.category]||0;

  const remaining=
    budget.monthlyLimit-spent;

  const percent=
    budget.monthlyLimit>0
      ? Math.min(
          100,
          spent/budget.monthlyLimit*100
        )
      : 0;

  const expectedByToday=
    budget.monthlyLimit*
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
    budget.monthlyLimit-projectedSpend;

  let forecast:BudgetStatus["forecast"]="safe";

  if(
    projectedSpend>budget.monthlyLimit ||
    remaining<0
  ){
    forecast="over";
  }else if(
    pacePercent>=90 ||
    projectedSpend>=budget.monthlyLimit*0.9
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
    forecast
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
