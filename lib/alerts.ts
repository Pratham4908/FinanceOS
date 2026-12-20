import {normalizeBudgetCategoryKey} from "./budget";
import {isSameLocalMonth} from "./finance";
import {Account,Goal,Transaction} from "./types";

export type AlertItem={
  id:string;
  title:string;
  message:string;
  severity:"info"|"warning"|"critical";
  createdAt:string;
  read:boolean;
};

export type AlertBudget={
  id:string;
  category:string;
  monthlyLimit:number;
  rollover:boolean;
};

export type AlertRecurring={
  id:string;
  name:string;
  accountId:string;
  amount:number;
  type:"income"|"expense";
  category:string;
  merchant?:string;
  frequency:"weekly"|"monthly"|"yearly";
  nextRun:string;
  active:boolean;
};

export type AlertPreferences = {
  largeTx?: boolean;
  budget?: boolean;
  lowBalance?: boolean;
  goalDeadline?: boolean;
  recurringDue?: boolean;
  topCategory?: boolean;
};

const daysBetween=(a:Date,b:Date)=>{
  if(Number.isNaN(a.getTime())||Number.isNaN(b.getTime()))return Number.NaN;
  return Math.ceil(
    (a.getTime()-b.getTime())/
    (1000*60*60*24)
  );
};

export function buildAlerts(
  transactions:Transaction[],
  budgets:AlertBudget[]=[],
  accounts:Account[]=[],
  goals:Goal[]=[],
  recurring:AlertRecurring[]=[],
  prefs?:AlertPreferences
):AlertItem[]{

  const out:AlertItem[]=[];
  const now=new Date();
  const enableLargeTx=prefs?.largeTx !== false;
  const enableBudget=prefs?.budget !== false;
  const enableLowBalance=prefs?.lowBalance !== false;
  const enableGoalDeadline=prefs?.goalDeadline !== false;
  const enableRecurringDue=prefs?.recurringDue !== false;
  const enableTopCategory=prefs?.topCategory !== false;

  const expenses=transactions.filter(
    t=>t.type==="expense"||t.type==="fee"
  );

  /*
   * 1. LARGE TRANSACTIONS
   */
  if(enableLargeTx){
    const avg=
      expenses.reduce(
        (sum,t)=>sum+t.amount,
        0
      )/(expenses.length||1);

    expenses
      .filter(
        t=>t.amount>Math.max(avg*4,10000)
      )
      .slice(0,5)
      .forEach(t=>{

        out.push({
          id:`anomaly_${t.id}`,
          title:"Large transaction detected",
          message:
            `${t.merchant||t.category} is significantly above your normal transaction size.`,
          severity:"warning",
          createdAt:t.date,
          read:false
        });

      });
  }

  /*
   * 2. BUDGET ALERTS
   */
  if(enableBudget){
    for(const b of budgets){

    if(b.monthlyLimit<=0)continue;

    const normalizedBudgetCategory=normalizeBudgetCategoryKey(b.category);
    const spent=expenses
      .filter(t=>{
        return(
          normalizeBudgetCategoryKey(t.category)===normalizedBudgetCategory&&
          isSameLocalMonth(t.date,now)
        );
      })
      .reduce(
        (sum,t)=>sum+t.amount,
        0
      );

    const ratio=spent/b.monthlyLimit;

    if(ratio>=1){

      out.push({
        id:`budget_exceeded_${b.id}`,
        title:`${b.category} budget exceeded`,
        message:
          `You are over the monthly limit by ₹${(spent-b.monthlyLimit).toFixed(0)}.`,
        severity:"critical",
        createdAt:now.toISOString(),
        read:false
      });

    }else if(ratio>=0.8){

      out.push({
        id:`budget_warning_${b.id}`,
        title:`${b.category} budget almost full`,
        message:
          `You have used ${Math.round(ratio*100)}% of this month's budget.`,
        severity:"warning",
        createdAt:now.toISOString(),
        read:false
      });

    }
    }
  }

  /*
   * 3. LOW ACCOUNT BALANCE
   */
  if(enableLowBalance){
    for(const account of accounts){

    if(
      account.type==="credit_card"||
      account.type==="investment"
    )continue;

    if(account.balance<5000){

      out.push({
        id:`low_balance_${account.id}`,
        title:"Low account balance",
        message:
          `${account.name} has only ₹${account.balance.toFixed(0)} available.`,
        severity:account.balance<1000
          ?"critical"
          :"warning",
        createdAt:now.toISOString(),
        read:false
      });

    }
    }
  }

  /*
   * 4. GOAL DEADLINE
   */
  if(enableGoalDeadline){
    for(const goal of goals){

    if(!goal.deadline||goal.current>=goal.target)continue;

    const deadline=new Date(goal.deadline);
    const days=daysBetween(deadline,now);

    if(Number.isFinite(days)&&days>=0&&days<=30){

      const remaining=Math.max(
        0,
        goal.target-goal.current
      );

      out.push({
        id:`goal_deadline_${goal.id}`,
        title:"Goal deadline approaching",
        message:
          `${goal.name} has ₹${remaining.toFixed(0)} remaining with ${days} day${days===1?"":"s"} left.`,
        severity:days<=7
          ?"critical"
          :"warning",
        createdAt:now.toISOString(),
        read:false
      });

    }
    }
  }

  /*
   * 5. RECURRING PAYMENT DUE
   */
  if(enableRecurringDue){
    for(const rule of recurring){

    if(!rule.active||rule.type!=="expense")continue;

    const next=new Date(rule.nextRun);
    const days=daysBetween(next,now);

    if(Number.isFinite(days)&&days>=0&&days<=7){

      out.push({
        id:`recurring_due_${rule.id}`,
        title:"Recurring payment due soon",
        message:
          `${rule.name} of ₹${rule.amount.toFixed(0)} is due in ${days} day${days===1?"":"s"}.`,
        severity:days<=1
          ?"critical"
          :"info",
        createdAt:now.toISOString(),
        read:false
      });

    }
    }
  }

  /*
   * 6. TOP SPENDING CATEGORY
   */
  if(enableTopCategory){
    const categoryTotals=
      expenses.reduce<Record<string,number>>(
        (acc,t)=>{
          if(isSameLocalMonth(t.date,now)){
            const cat = t.category || "Other";
            acc[cat]=
              (acc[cat]||0)+t.amount;
          }

          return acc;
        },
        {}
      );

    const top=Object.entries(categoryTotals)
      .sort((a,b)=>b[1]-a[1])[0];

    if(top&&top[1]>0){

      out.push({
        id:"top_category",
        title:"Top spending category",
        message:
          `${top[0]} is your largest spending category this month.`,
        severity:"info",
        createdAt:now.toISOString(),
        read:false
      });

    }
  }

  return out;
}
