import {pullAll,replaceCloudSnapshot} from "./cloud";
import {useFinanceStore} from "./store";
import {processSyncQueue} from "./syncEngine";
import {
  normalizeAccount,
  normalizeAsset,
  normalizeBudget,
  normalizeGoal,
  normalizeHolding,
  normalizeLiability,
  normalizeRecurring,
  normalizeTransaction,
} from "./normalize";
import {reconcileAccounts} from "./reconcile";

export type SyncResult={ok:boolean;message:string;processed?:number;failed?:number;offline?:boolean};

export async function syncNow():Promise<SyncResult>{
 try{
  const queued=await processSyncQueue();
  if(queued.offline)return {ok:false,message:"You are offline. Changes remain queued and will retry later.",offline:true};
  const cloud=await pullAll();
  if(!cloud)return {ok:false,message:"Sign in to sync your Finance OS data."};
  const state=useFinanceStore.getState();
  const merge=(local:any[],remote:any[])=>{
   const map=new Map<string,any>();
   for(const x of remote)map.set(String(x.id),x);
   for(const x of local)map.set(String(x.id),x);
   return [...map.values()];
  };
  const next={
   accounts:reconcileAccounts(
    state.accounts,
    (cloud.accounts||[]).map(normalizeAccount)
   ),
   transactions:merge(state.transactions,(cloud.transactions||[]).map(normalizeTransaction)),
   assets:merge(state.assets,(cloud.assets||[]).map(normalizeAsset)),
   liabilities:merge(state.liabilities,(cloud.liabilities||[]).map(normalizeLiability)),
   goals:merge(state.goals,(cloud.goals||[]).map(normalizeGoal)),
   budgets:merge(state.budgets,(cloud.budgets||[]).map(normalizeBudget)),
   holdings:merge(state.holdings,(cloud.holdings||[]).map(normalizeHolding)),
   recurring:merge(state.recurring,(cloud.recurring||[]).map(normalizeRecurring))
  };
  useFinanceStore.setState(next);
  const latest=useFinanceStore.getState();
  await replaceCloudSnapshot(latest);
  return {ok:true,message:queued.failed?`Sync completed with ${queued.failed} queued item(s) still retrying.`:"Sync completed.",processed:queued.processed,failed:queued.failed};
 }catch{return {ok:false,message:"Cloud sync failed. Your local records remain available."}}
}
