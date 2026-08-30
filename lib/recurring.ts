import { Transaction } from "./types";
import { createId } from "./id";

export type RecurringRule={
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

export function nextOccurrence(
  rule:RecurringRule,
  from=new Date()
){
  const d=new Date(from);

  if(rule.frequency==="weekly"){
    d.setDate(d.getDate()+7);
  }

  if(rule.frequency==="monthly"){
    d.setMonth(d.getMonth()+1);
  }

  if(rule.frequency==="yearly"){
    d.setFullYear(d.getFullYear()+1);
  }

  return d.toISOString();
}

export function materializeDueRules(
  rules:RecurringRule[],
  now=new Date()
){
  const due:RecurringRule[]=[];

  const updated=rules.map(rule=>{
    if(!rule.active){
      return rule;
    }

    let nextRun=new Date(rule.nextRun);

    if(Number.isNaN(nextRun.getTime())){
      return rule;
    }

    if(nextRun>now){
      return rule;
    }

    /*
     * Catch up every missed occurrence.
     *
     * We intentionally materialize each occurrence separately
     * instead of jumping directly from the old date to "now".
     */
    while(nextRun<=now){
      due.push({
        ...rule,
        nextRun:nextRun.toISOString()
      });

      nextRun=new Date(
        nextOccurrence(rule,nextRun)
      );
    }

    return {
      ...rule,
      nextRun:nextRun.toISOString()
    };
  });

  return {
    due,
    updated
  };
}

export function transactionFromRule(
  rule:RecurringRule,
  date=new Date()
):Transaction{
  const occurrenceDate=date.toISOString();

  return {
    id:createId(),
    accountId:rule.accountId,
    amount:rule.amount,
    type:rule.type,
    category:rule.category,
    merchant:rule.merchant,
    date:occurrenceDate,
    source:"recurring",
    externalId:
      `recurring:${rule.id}:${occurrenceDate}`
  };
}
