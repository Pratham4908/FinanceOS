import {Transaction} from "./types";
import {isIncomeCashflowTransaction, monthlyCashFlow} from "./finance";

export type CategoryReport = {
  category:string;
  amount:number;
  percent:number;
};

export type AccountReport = {
  accountId:string;
  amount:number;
};

export function monthKey(date:Date){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
}

export function shiftMonth(month:Date,delta:number){
  return new Date(
    month.getFullYear(),
    month.getMonth()+delta,
    1
  );
}

export function monthLabel(month:Date){
  return month.toLocaleDateString("en-IN",{
    month:"long",
    year:"numeric"
  });
}

function isSameMonth(date:string,month:Date){
  const d=new Date(date);

  return (
    d.getFullYear()===month.getFullYear() &&
    d.getMonth()===month.getMonth()
  );
}

function expenseTransaction(t:Transaction){
  return t.type==="expense"||t.type==="fee";
}

function incomeTransaction(t:Transaction){
  return isIncomeCashflowTransaction(t);
}

export function monthlyReport(
  transactions:Transaction[],
  month=new Date()
){
  const cf=monthlyCashFlow(transactions,month);

  const byCategory=transactions
    .filter(t=>isSameMonth(t.date,month)&&expenseTransaction(t))
    .reduce<Record<string,number>>((out,t)=>{
      out[t.category]=(out[t.category]||0)+t.amount;
      return out;
    },{});

  const total=Object.values(byCategory)
    .reduce((sum,n)=>sum+n,0);

  const categories:CategoryReport[]=Object.entries(byCategory)
    .sort((a,b)=>b[1]-a[1])
    .map(([category,amount])=>({
      category,
      amount,
      percent:total?(amount/total)*100:0
    }));

  const topCategories=categories
    .slice(0,5)
    .map(x=>[x.category,x.amount] as [string,number]);

  const accountExpenses=transactions
    .filter(t=>isSameMonth(t.date,month)&&expenseTransaction(t))
    .reduce<Record<string,number>>((out,t)=>{
      out[t.accountId]=(out[t.accountId]||0)+t.amount;
      return out;
    },{});

  return {
    month:monthKey(month),
    income:cf.income,
    expenses:cf.expenses,
    savings:cf.income-cf.expenses,
    savingsRate:cf.income
      ?((cf.income-cf.expenses)/cf.income)*100
      :0,
    categories,
    topCategories,
    accountExpenses:Object.entries(accountExpenses)
      .map(([accountId,amount])=>({
        accountId,
        amount
      }))
      .sort((a,b)=>b.amount-a.amount),
    transactionCount:transactions.filter(
      t=>isSameMonth(t.date,month)
    ).length,
    incomeTransactionCount:transactions.filter(
      t=>isSameMonth(t.date,month)&&incomeTransaction(t)
    ).length,
    expenseTransactionCount:transactions.filter(
      t=>isSameMonth(t.date,month)&&expenseTransaction(t)
    ).length
  };
}

export function compareMonths(
  transactions:Transaction[],
  month=new Date()
){
  const current=monthlyReport(transactions,month);
  const previous=monthlyReport(
    transactions,
    shiftMonth(month,-1)
  );

  const change=(currentValue:number,previousValue:number)=>{
    if(previousValue===0){
      return currentValue===0?0:null;
    }

    return ((currentValue-previousValue)/previousValue)*100;
  };

  return {
    current,
    previous,
    incomeChange:change(current.income,previous.income),
    expenseChange:change(current.expenses,previous.expenses),
    savingsChange:change(current.savings,previous.savings)
  };
}

export function recurringExpenseTotal(
  transactions:Transaction[],
  month=new Date()
){
  return transactions
    .filter(
      t=>
        isSameMonth(t.date,month)&&
        expenseTransaction(t)&&
        t.source==="recurring"
    )
    .reduce((sum,t)=>sum+t.amount,0);
}

export function anomalyCandidates(
  transactions:Transaction[]
){
  if(!transactions.length)return [];

  const expenses=transactions.filter(
    t=>t.type==="expense"||t.type==="fee"
  );

  const avg=expenses.reduce(
    (sum,t)=>sum+t.amount,
    0
  )/(expenses.length||1);

  return expenses
    .filter(
      t=>t.amount>Math.max(avg*3,5000)
    )
    .sort((a,b)=>b.amount-a.amount);
}
