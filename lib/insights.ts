import {isIncomeCashflowTransaction} from "./finance";
import {Transaction} from "./types";

export type InsightSeverity="info"|"warning"|"critical";

export type Insight={
  id:string;
  severity:InsightSeverity;
  title:string;
  message:string;
  amount?:number;
};

function monthKey(date:Date){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
}

function shiftMonth(date:Date,delta:number){
  return new Date(
    date.getFullYear(),
    date.getMonth()+delta,
    1
  );
}

function isMonth(date:string,month:Date){
  const d=new Date(date);
  return (
    d.getFullYear()===month.getFullYear()&&
    d.getMonth()===month.getMonth()
  );
}

function expense(t:Transaction){
  return t.type==="expense"||t.type==="fee";
}

function income(t:Transaction){
  return isIncomeCashflowTransaction(t);
}

export function generateInsights(
  ts:Transaction[],
  month=new Date()
):Insight[]{

  const out:Insight[]=[];

  const expenses=ts.filter(expense);
  const currentExpenses=expenses.filter(
    t=>isMonth(t.date,month)
  );

  const currentIncome=ts
    .filter(t=>isMonth(t.date,month)&&income(t))
    .reduce((sum,t)=>sum+t.amount,0);

  const currentExpenseTotal=currentExpenses
    .reduce((sum,t)=>sum+t.amount,0);

  /*
   * 1. LARGE TRANSACTIONS
   */
  if(expenses.length){

    const average=expenses.reduce(
      (sum,t)=>sum+t.amount,
      0
    )/expenses.length;

    currentExpenses
      .filter(
        t=>t.amount>Math.max(average*3,5000)
      )
      .sort((a,b)=>b.amount-a.amount)
      .slice(0,5)
      .forEach(t=>{
        out.push({
          id:`large_${t.id}`,
          severity:t.amount>=Math.max(average*6,20000)
            ?"critical"
            :"warning",
          title:"Unusually large expense",
          message:`${t.merchant||t.category} is much larger than your typical expense.`,
          amount:t.amount
        });
      });
  }

  /*
   * 2. TOP CATEGORY
   */
  const categoryTotals=currentExpenses.reduce<
    Record<string,number>
  >((result,t)=>{
    result[t.category]=
      (result[t.category]||0)+t.amount;
    return result;
  },{});

  const categories=Object.entries(categoryTotals)
    .sort((a,b)=>b[1]-a[1]);

  const top=categories[0];

  if(top){

    const percent=currentExpenseTotal
      ?(top[1]/currentExpenseTotal)*100
      :0;

    out.push({
      id:"top_category",
      severity:percent>=50?"warning":"info",
      title:"Top spending category",
      message:`${top[0]} accounts for ${percent.toFixed(1)}% of this month's spending.`,
      amount:top[1]
    });
  }

  /*
   * 3. MONTH-OVER-MONTH EXPENSE CHANGE
   */
  const previousMonth=shiftMonth(month,-1);

  const previousExpenses=expenses
    .filter(t=>isMonth(t.date,previousMonth))
    .reduce((sum,t)=>sum+t.amount,0);

  if(previousExpenses>0){

    const change=
      ((currentExpenseTotal-previousExpenses)/
      previousExpenses)*100;

    if(change>=20){

      out.push({
        id:"expense_increase",
        severity:change>=50?"critical":"warning",
        title:"Spending increased",
        message:`Your spending is ${change.toFixed(1)}% higher than last month.`,
        amount:currentExpenseTotal
      });

    }else if(change<=-20){

      out.push({
        id:"expense_decrease",
        severity:"info",
        title:"Spending decreased",
        message:`Your spending is ${Math.abs(change).toFixed(1)}% lower than last month.`,
        amount:currentExpenseTotal
      });
    }
  }

  /*
   * 4. SAVINGS RATE
   */
  if(currentIncome>0){

    const savings=currentIncome-currentExpenseTotal;
    const rate=(savings/currentIncome)*100;

    if(rate<10){

      out.push({
        id:"low_savings_rate",
        severity:rate<0?"critical":"warning",
        title:"Low savings rate",
        message:`Only ${rate.toFixed(1)}% of this month's income remains after tracked spending.`,
        amount:savings
      });

    }else if(rate>=30){

      out.push({
        id:"strong_savings_rate",
        severity:"info",
        title:"Strong savings rate",
        message:`You are currently retaining ${rate.toFixed(1)}% of tracked income this month.`,
        amount:savings
      });
    }
  }

  /*
   * 5. RECURRING SPENDING
   */
  const recurringTotal=currentExpenses
    .filter(t=>t.source==="recurring")
    .reduce((sum,t)=>sum+t.amount,0);

  if(
    recurringTotal>0&&
    currentExpenseTotal>0
  ){

    const percent=
      (recurringTotal/currentExpenseTotal)*100;

    if(percent>=30){

      out.push({
        id:"recurring_cost",
        severity:"warning",
        title:"Recurring costs are significant",
        message:`Recurring expenses account for ${percent.toFixed(1)}% of this month's spending.`,
        amount:recurringTotal
      });
    }else{

      out.push({
        id:"recurring_summary",
        severity:"info",
        title:"Recurring spending",
        message:`Your recurring rules contributed ${percent.toFixed(1)}% of this month's spending.`,
        amount:recurringTotal
      });
    }
  }

  /*
   * 6. CATEGORY CONCENTRATION
   */
  if(categories.length>=2&&currentExpenseTotal>0){

    const topThree=categories
      .slice(0,3)
      .reduce((sum,[,amount])=>sum+amount,0);

    const percent=
      (topThree/currentExpenseTotal)*100;

    if(percent>=75){

      out.push({
        id:"category_concentration",
        severity:"warning",
        title:"Spending is concentrated",
        message:`Your top three categories make up ${percent.toFixed(1)}% of this month's spending.`,
        amount:topThree
      });
    }
  }

  /*
   * 7. NO-SPENDING / NO-INCOME SIGNAL
   */
  if(!currentExpenses.length&&currentIncome===0){

    out.push({
      id:`quiet_${monthKey(month)}`,
      severity:"info",
      title:"Not enough activity yet",
      message:"Record more transactions to unlock stronger financial signals."
    });
  }

  /*
   * Keep the most useful signals first.
   */
  const severityRank={
    critical:0,
    warning:1,
    info:2
  };

  return out
    .sort(
      (a,b)=>
        severityRank[a.severity]-
        severityRank[b.severity]
    )
    .slice(0,12);
}
