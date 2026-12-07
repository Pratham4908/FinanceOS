import {Snapshot} from "./networth";
import {materializeDueRules,RecurringRule,transactionFromRule} from "./recurring";
import {Account,Asset,Liability,Transaction} from "./types";
import {netWorth,toLocalDateKey,totalAssets,totalLiabilities} from "./finance";

export function createDailySnapshot(accounts:Account[],assets:Asset[],liabilities:Liability[],existing:Snapshot[],now=new Date()){
 const day=toLocalDateKey(now);
 if(!day||existing.some(s=>toLocalDateKey(s.date)===day)) return null;
 return {id:`snap_${day}`,date:now.toISOString(),netWorth:netWorth(accounts,assets,liabilities),assets:totalAssets(accounts,assets),liabilities:totalLiabilities(accounts,liabilities)};
}
export function executeDueRecurring(rules:RecurringRule[],now=new Date()){
 const {due,updated}=materializeDueRules(rules,now);

 /*
  * IMPORTANT:
  *
  * Each due rule represents ONE specific historical occurrence.
  * transactionFromRule() must therefore receive that occurrence's
  * nextRun date, NOT the current automation execution time.
  *
  * This preserves:
  *
  *   transaction date
  *   recurring externalId
  *   idempotency
  *   missed-occurrence catch-up
  *
  * Example:
  *
  *   June occurrence -> June 1
  *   July occurrence -> July 1
  *   August occurrence -> August 1
  *
  * rather than assigning all of them today's date.
  */
 const transactions=due.map(rule=>
   transactionFromRule(
     rule,
     new Date(rule.nextRun)
   )
 );

 return {
  transactions,
  rules:updated
 };
}
