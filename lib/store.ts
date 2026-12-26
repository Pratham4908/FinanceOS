import { logger } from "./logger";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { Account, Liability, Transaction, MonthlySavingsSweep } from "./types";
import { applyTransactionToAccounts, isInrCurrency, round2 } from "./finance";
import { calculateSavingsSweepBreakdown, normalizeBudgetCategoryKey } from "./budget";
import {
  saveAccount,
  saveTransaction,
  deleteTransaction as deleteCloudTransaction,
  deleteAccount as deleteCloudAccount,
  saveGoal,
  deleteGoal as deleteCloudGoal,
  saveBudget,
  deleteBudget as deleteCloudBudget,
  saveAsset,
  deleteAsset as deleteCloudAsset,
  saveLiability,
  deleteLiability as deleteCloudLiability,
  saveHolding,
  deleteHolding as deleteCloudHolding,
  saveInvestmentTransaction,
  deleteInvestmentTransaction as deleteCloudInvestmentTransaction,
  saveRecurring,
  deleteRecurring as deleteCloudRecurring,
  saveFixedDeposit,
  deleteFixedDeposit as deleteCloudFixedDeposit,
  saveSavingsSweep,
  deleteSavingsSweep as deleteCloudSavingsSweep,
  saveDocument,
  deleteDocument as deleteCloudDocument,
  saveUserPreferences,
  pullAll,
  rememberCloudAccountId,
} from "./cloud";
import {
  getPrivateStorageKey,
} from "./privateStorage";
import {
  readSecureLedger,
} from "./secureLedgerStorage";
import { createId } from "./id";
import { buildAlerts } from "./alerts";
import { createDailySnapshot, executeDueRecurring } from "./automation";
import { transactionsToCSV, validateBackup } from "./io";
import {
  buildCloudToLocalAccountIdMap,
  reconcileAccounts,
  reconcileTransactions,
} from "./reconcile";
import {
  normalizeAccount,
  normalizeAsset,
  normalizeBudget,
  normalizeDocument,
  normalizeFixedDeposit,
  normalizeGoal,
  normalizeHolding,
  normalizeInvestmentTransaction,
  normalizeLiability,
  normalizeRecurring,
  normalizeSavingsSweep,
  normalizeTransaction,
} from "./normalize";
import { applyTheme, ThemeMode, THEME_STORAGE_KEY, getInitialTheme } from "@/constants/theme";
import { chooseLatest, enqueueSync, loadSyncQueue, loadDeadLetterSyncQueue } from "./syncQueue";
import { hasPendingBackupUpload, queueBackupUpload, setPendingBackupUpload } from "./backupSync";
import { supabase } from "./supabase";
import {
  defaultInitialAccounts,
  defaultInitialAssets,
  defaultInitialBudgets,
  defaultInitialGoals,
  defaultInitialLiabilities,
  defaultInitialTransactions,
  demoAccounts,
  demoAssets,
  demoFixedDeposits,
  demoLiabilities,
  demoTransactions,
  isLegacyDemoAccount,
  isLegacyDemoAsset,
  isLegacyDemoHolding,
  isLegacyDemoLiability,
  isLegacyDemoTransaction,
  isTestEnv,
} from "./storeModules/demoData";
import {
  enqueueOfflineSync,
  flushPendingPersists,
  getActiveUserId,
  getHiddenAccountBalancesKey,
  getStorageKey,
  patchById as patch,
  persistState as persist,
  readAlertPrefs,
  saveChangedAccounts,
  setActiveUserId,
  withoutArchivedCloudAccounts,
} from "./storeModules/persistence";
import { getDataResetGeneration, isDataResetInProgress } from "./realtimeStatus";
import type {
  Budget,
  FinanceState,
  FullFinancialSyncResult,
  Holding,
  RecurringRule,
  State,
} from "./storeModules/types";

export { getActiveUserId, setActiveUserId };
export type { Budget, FinanceState, FullFinancialSyncResult, Holding, RecurringRule, State };

export async function persistCurrentStoreState(): Promise<void> {
  await persist(useFinanceStore.getState());
}

let automationsMutex: Promise<void> | null = null;
let pendingBackupSync: Promise<boolean> | null = null;
const skippedZeroSweepCache = new Set<string>();
let sweepCacheInputs: { budgets: State["budgets"]; transactions: State["transactions"]; accounts: State["accounts"] } | null = null;
const pendingTransactionSyncs = new Set<Promise<void>>();

function remapAccountReferences(state: State, oldId: string, newId: string): State {
  if (oldId === newId) return state;
  const remap = (id: string | undefined) => id === oldId ? newId : id;
  const accounts = (rows: Account[]) => {
    const hasNew = rows.some(row => row.id === newId);
    return rows.filter(row => !(hasNew && row.id === oldId))
      .map(row => row.id === oldId ? { ...row, id: newId } : row);
  };
  return {
    ...state,
    accounts: accounts(state.accounts),
    archivedAccounts: accounts(state.archivedAccounts),
    transactions: state.transactions.map(tx => ({
      ...tx, accountId: remap(tx.accountId)!, destinationAccountId: remap(tx.destinationAccountId)
    })),
    recurring: state.recurring.map(rule => ({ ...rule, accountId: remap(rule.accountId)! })),
    savingsSweeps: state.savingsSweeps.map(sweep => ({
      ...sweep, destinationAccountId: remap(sweep.destinationAccountId)!
    })),
    savingsSweepSourceAccountId: remap(state.savingsSweepSourceAccountId || undefined) || null,
    savingsSweepDestinationAccountId: remap(state.savingsSweepDestinationAccountId || undefined) || null,
    hiddenAccountBalanceIds: state.hiddenAccountBalanceIds.map(id => remap(id)!)
  };
}

function removeSweepContribution(
  sweep: MonthlySavingsSweep, tx: Transaction, remainingTransactions: Transaction[]
): MonthlySavingsSweep | null {
  const detail = tx.tags?.find(tag => tag.startsWith("sweep-detail:"));
  if (!detail) {
    // Older sweeps lack per-transfer details. Preserve any later top-ups.
    const breakdown: MonthlySavingsSweep["breakdown"] = [];
    for (const other of remainingTransactions) {
      if (other.id===tx.id || other.category!=="Savings Sweep" || !other.note?.includes(sweep.month)) continue;
      const otherDetail=other.tags?.find(tag=>tag.startsWith("sweep-detail:"));
      if (!otherDetail) continue;
      try {
        const lines=JSON.parse(otherDetail.slice("sweep-detail:".length));
        if (Array.isArray(lines)) breakdown.push(...lines);
      } catch { /* Ignore malformed historical detail. */ }
    }
    const totalSwept=round2(breakdown.reduce((sum,line)=>sum+line.unspentAmount,0));
    return totalSwept>0 ? {...sweep,breakdown,totalSwept} : null;
  }
  let lines: MonthlySavingsSweep["breakdown"];
  try { lines = JSON.parse(detail.slice("sweep-detail:".length)); } catch { return null; }
  if (!Array.isArray(lines)) return null;
  const remaining = sweep.breakdown.map(line => ({ ...line }));
  for (const line of lines) {
    let amount = Number(line.unspentAmount);
    for (const item of remaining) {
      if (normalizeBudgetCategoryKey(item.category)!==normalizeBudgetCategoryKey(line.category)) continue;
      const take = Math.min(item.unspentAmount, Math.max(0, amount));
      item.unspentAmount = round2(item.unspentAmount-take);
      amount = round2(amount-take);
    }
  }
  const breakdown = remaining.filter(line => line.unspentAmount>0);
  const totalSwept = round2(breakdown.reduce((sum,line)=>sum+line.unspentAmount,0));
  return totalSwept>0 ? { ...sweep, breakdown, totalSwept } : null;
}

export async function waitForPendingBackupSync(): Promise<boolean> {
  if (!pendingBackupSync) return !(await hasPendingBackupUpload());
  return pendingBackupSync;
}

export async function waitForPendingTransactionSyncs(): Promise<void> {
  if (!pendingTransactionSyncs.size) return;
  await Promise.allSettled(Array.from(pendingTransactionSyncs));
}

function enqueueOfflineUpsertIfActive<
  K extends
    | "accounts"
    | "transactions"
    | "assets"
    | "liabilities"
    | "goals"
    | "budgets"
    | "holdings"
    | "recurring"
    | "investmentTransactions"
    | "fixedDeposits"
    | "documents"
>(entity: K, id: string, payload: any) {
  const list = useFinanceStore.getState()[entity] as Array<{ id: string }> | undefined;
  if (!Array.isArray(list) || !list.some((item) => item.id === id)) return;
  enqueueOfflineSync(entity, id, "upsert", payload);
}

export const useFinanceStore=create<State>((set,get)=>({
accounts:defaultInitialAccounts,archivedAccounts:[],transactions:defaultInitialTransactions,assets:defaultInitialAssets,liabilities:defaultInitialLiabilities,
goals:defaultInitialGoals,budgets:defaultInitialBudgets,
snapshots:[],holdings:[],recurring:[],investmentTransactions:[],documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,hydrated:false,
 themeMode:getInitialTheme(),hideBalances:false,hiddenAccountBalanceIds:[],hasCompletedOnboarding:false,isPremium:false,subscriptionTier:"free",subscriptionExpiry:null,lastAutoSyncTime:null,isAutoSyncing:false,

hydrate:async(userId?:string)=>{
 if(userId!==undefined){setActiveUserId(userId);}
 const storageKey=getStorageKey(getActiveUserId());
 let loaded: { data: any; migrated: boolean } = { data: null, migrated: false };
 let d: any = null;
 try {
  loaded = await readSecureLedger(storageKey);
  d = loaded.data;
 } catch {
  logger.error("Encrypted ledger could not be read; preserving saved records");
  throw new Error("The saved FinanceOS ledger could not be safely opened.");
 }
 const savedThemeKey=await AsyncStorage.getItem(THEME_STORAGE_KEY);

 if(d){

  const archivedAccounts = (d.archivedAccounts || []).filter((a: any) => isTestEnv || !isLegacyDemoAccount(a));
  const archivedAccountIds = new Set(archivedAccounts.map((account: Account) => account.id));
  const accounts = (d.accounts || []).filter((a: any) =>
   (isTestEnv || !isLegacyDemoAccount(a)) && !archivedAccountIds.has(a.id)
  );

  const seenTransactionIds=new Set<string>();
  const transactions=(d.transactions||[]).filter((t:any)=>{
   if(!t?.id)return false;
   if(!isTestEnv && isLegacyDemoTransaction(t)) return false;
   if(seenTransactionIds.has(t.id))return false;
   seenTransactionIds.add(t.id);
   return true;
  });

  const assets = (d.assets || []).filter((as: any) => isTestEnv || !isLegacyDemoAsset(as));
  const liabilities = (d.liabilities || []).filter((l: any) => isTestEnv || !isLegacyDemoLiability(l));
  const holdings = (d.holdings || []).filter((h: any) => isTestEnv || !isLegacyDemoHolding(h));
  const goals = (d.goals || []).filter((g: any) => isTestEnv || g.id !== "g1");
  const budgets = (d.budgets || []).filter((b: any) => isTestEnv || (b.id !== "b1" && b.id !== "b2"));

  const themeMode: ThemeMode = (savedThemeKey as ThemeMode) || (d.themeMode as ThemeMode) || getInitialTheme();
  applyTheme(themeMode);
  const scopedHideKey = getPrivateStorageKey("financeos_hide_balances");
  const savedHide =
    (await AsyncStorage.getItem(scopedHideKey)) ??
    (getActiveUserId() === null ? await AsyncStorage.getItem("financeos_hide_balances") : null);
  const hideBalances = savedHide !== null ? savedHide === "true" : (d.hideBalances ?? false);
  let hiddenAccountBalanceIds:string[]=[];
  try{
   const rawHidden=await AsyncStorage.getItem(getHiddenAccountBalancesKey());
   const parsedHidden=rawHidden?JSON.parse(rawHidden):[];
   if(Array.isArray(parsedHidden))hiddenAccountBalanceIds=parsedHidden.filter((id:any)=>typeof id==="string");
  }catch{}

  const cleanedFds = (d.fixedDeposits||[]).filter((fd:any)=>isTestEnv||(typeof fd?.id==="string"&&!fd.id.startsWith("mock_")));
  const recordsWerePruned =
   accounts.length !== (d.accounts || []).length ||
   archivedAccounts.length !== (d.archivedAccounts || []).length ||
   transactions.length !== (d.transactions || []).length ||
   assets.length !== (d.assets || []).length ||
   liabilities.length !== (d.liabilities || []).length ||
   holdings.length !== (d.holdings || []).length ||
   goals.length !== (d.goals || []).length ||
   budgets.length !== (d.budgets || []).length ||
   cleanedFds.length !== (d.fixedDeposits || []).length;

  set({
   ...d,
   hideBalances,
   hiddenAccountBalanceIds,
   accounts,
   archivedAccounts,
   transactions,
   assets,
   liabilities,
   holdings,
   goals,
   budgets,
   themeMode,
   // Paid features remain locked until a trusted purchase verifier is integrated.
   isPremium: false,
   subscriptionTier: "free",
   subscriptionExpiry: null,
   lastAutoSyncTime: d.lastAutoSyncTime || null,
   isAutoSyncing: false,
   snapshots:d.snapshots||[],
   recurring:d.recurring||[],
   investmentTransactions:d.investmentTransactions||[],
   documents:d.documents||[],
   alerts:d.alerts||[],
   fixedDeposits:cleanedFds,
   savingsSweeps:d.savingsSweeps||[],
   savingsSweepSourceAccountId:d.savingsSweepSourceAccountId||null,
   savingsSweepDestinationAccountId:d.savingsSweepDestinationAccountId||null,
   savingsSweepEnabledFromMonth:d.savingsSweepEnabledFromMonth||null,
   hasCompletedOnboarding: d.hasCompletedOnboarding !== undefined ? !!d.hasCompletedOnboarding : false,
   hydrated:true
  });

  if (loaded.migrated || recordsWerePruned) {
   await persist(get());
  }

 }else{
  const themeMode: ThemeMode = (savedThemeKey as ThemeMode) || getInitialTheme();
  applyTheme(themeMode);
  let hiddenAccountBalanceIds:string[]=[];
  try{
   const rawHidden=await AsyncStorage.getItem(getHiddenAccountBalancesKey());
   const parsedHidden=rawHidden?JSON.parse(rawHidden):[];
   if(Array.isArray(parsedHidden))hiddenAccountBalanceIds=parsedHidden.filter((id:any)=>typeof id==="string");
  }catch{}
  set({
   accounts:isTestEnv ? defaultInitialAccounts : [],
   archivedAccounts:[],
   transactions:isTestEnv ? defaultInitialTransactions : [],
   assets:isTestEnv ? defaultInitialAssets : [],
   liabilities:isTestEnv ? defaultInitialLiabilities : [],
   goals:isTestEnv ? defaultInitialGoals : [],
   budgets:isTestEnv ? defaultInitialBudgets : [],
   fixedDeposits:[],
   savingsSweeps:[],
   savingsSweepSourceAccountId:null,
   savingsSweepDestinationAccountId:null,
   savingsSweepEnabledFromMonth:null,
   snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
   documents:[],alerts:[],hydrated:true,themeMode,hideBalances:false,hiddenAccountBalanceIds
  });
 }
},

syncFromCloud:async cloud=>{

 logger.info("FINANCE SYNCFROMCLOUD ENTERED");

 if(!cloud){

   logger.info("FINANCE SYNCFROMCLOUD NO CLOUD DATA");

   return false;
 }

 const syncStartUserId = getActiveUserId();
 const syncStartResetGen = getDataResetGeneration();
 const pendingOps = await loadSyncQueue().catch(() => []);
 const c=get();

 logger.info("FINANCE SYNCFROMCLOUD LOCAL COUNTS");

 logger.info("FINANCE SYNCFROMCLOUD CLOUD COUNTS");

 /*
  * Resolve local account IDs (for example "a1") to their
  * Supabase UUIDs before any local-only transaction is uploaded.
  */
  for(const localAccount of [...(c.accounts||[]),...(c.archivedAccounts||[])]){

   if(!localAccount?.id)continue;

   const localId=String(localAccount.id);

   if(
     /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(localId)
   ){
     continue;
   }

   const localName=String(localAccount.name||"").trim().toLowerCase();
   const localType=String(localAccount.type||"bank").trim().toLowerCase();
   const localInst=String(localAccount.institution||"").trim().toLowerCase();

   if(!localName)continue;

   const sameNameCandidates=(cloud.accounts||[]).filter((account:any)=>
     !account?.is_deleted && String(account?.name||"").trim().toLowerCase()===localName
   );
   const cloudAccount=
     sameNameCandidates.find((account:any)=>
       String(account?.type||"bank").trim().toLowerCase()===localType &&
       String(account?.institution||"").trim().toLowerCase()===localInst
     ) ||
     (sameNameCandidates.length===1 ? sameNameCandidates[0] : undefined);

   if(cloudAccount?.id){
     rememberCloudAccountId(
       localId,
       String(cloudAccount.id)
     );
   }
 }

 logger.info("FINANCE SYNCFROMCLOUD BEFORE TRANSACTION RECONCILIATION");

 const pendingEditByEntity = new Map<string, Set<string>>();
 const pendingDeleteByEntity = new Map<string, Set<string>>();
 for (const op of pendingOps) {
   const eKey = String(op.entity || "").toLowerCase();
   const mapRef = op.action === "delete" ? pendingDeleteByEntity : pendingEditByEntity;
   let setRef = mapRef.get(eKey);
   if (!setRef) {
     setRef = new Set<string>();
     mapRef.set(eKey, setRef);
   }
   setRef.add(String(op.entityId));
 }
 const pendingTxEdits = pendingEditByEntity.get("transactions");
 const pendingTxDeletes = pendingDeleteByEntity.get("transactions");
 const pendingAccEdits = pendingEditByEntity.get("accounts");
 const pendingAccDeletes = pendingDeleteByEntity.get("accounts");

 const allCloudTxNormalized = (cloud.transactions || []).map(normalizeTransaction);
 const deletedCloudTxIds = new Set(
   allCloudTxNormalized.filter((item: any) => item.isDeleted).map((item: any) => String(item.id))
 );
 const localTxsWithoutCloudTombstones: Transaction[] = [];
 let accountsAdjustedForRemoteDeletes = c.accounts;
 let archivedAdjustedForRemoteDeletes = c.archivedAccounts || [];

 for (const localTx of c.transactions) {
   if (deletedCloudTxIds.has(String(localTx.id)) && !pendingTxEdits?.has(String(localTx.id))) {
     accountsAdjustedForRemoteDeletes = applyTransactionToAccounts(
       accountsAdjustedForRemoteDeletes,
       localTx,
       -1
     );
     archivedAdjustedForRemoteDeletes = applyTransactionToAccounts(
       archivedAdjustedForRemoteDeletes,
       localTx,
       -1
     );
   } else {
     localTxsWithoutCloudTombstones.push(localTx);
   }
 }

 const cloudTransactions=
   allCloudTxNormalized.filter((item:any)=>!item.isDeleted);

 logger.info("FINANCE SYNCFROMCLOUD AFTER TRANSACTION NORMALIZATION");

 const allCloudAccountsNormalized = (cloud.accounts || []).map(normalizeAccount);
 const deletedCloudAccountIds = new Set(
   allCloudAccountsNormalized.filter((a: any) => a.isDeleted).map((a: any) => String(a.id))
 );
 accountsAdjustedForRemoteDeletes = accountsAdjustedForRemoteDeletes.filter(
   (a) => !deletedCloudAccountIds.has(String(a.id)) || pendingAccEdits?.has(String(a.id))
 );
 archivedAdjustedForRemoteDeletes = archivedAdjustedForRemoteDeletes.filter(
   (a) => !deletedCloudAccountIds.has(String(a.id)) || pendingAccEdits?.has(String(a.id))
 );

 const cloudAccountsNormalized = allCloudAccountsNormalized.filter((a:any)=>!a.isDeleted);
 const cloudToLocalAccountId = buildCloudToLocalAccountIdMap(
   [...accountsAdjustedForRemoteDeletes, ...archivedAdjustedForRemoteDeletes],
   cloudAccountsNormalized
 );

 const tx=reconcileTransactions(
   localTxsWithoutCloudTombstones,
   cloudTransactions,
   cloudToLocalAccountId,
   {
     pendingEditIds: pendingTxEdits,
     pendingDeleteIds: pendingTxDeletes,
   }
 );

 logger.info("FINANCE SYNCFROMCLOUD AFTER TRANSACTION RECONCILIATION");

 logger.info("RECONCILIATION DETAILS");

 const archivedFromCloud=cloudAccountsNormalized.filter((a:any)=>a.archived);
 const activeFromCloud=cloudAccountsNormalized.filter((a:any)=>!a.archived);
 const nextArchivedAccounts=[
   ...archivedAdjustedForRemoteDeletes.filter(localAcc=>!activeFromCloud.some((ca:any)=>String(ca.id)===String(localAcc.id))),
 ];
 for(const ca of archivedFromCloud){
   if(!nextArchivedAccounts.some(x=>String(x.id)===String(ca.id))){
     nextArchivedAccounts.push(ca);
   }
 }

 const preserveBalanceIds = new Set<string>();
 for (const localTx of tx.localOnly) {
   if (localTx.accountId) preserveBalanceIds.add(String(localTx.accountId));
   if (localTx.destinationAccountId) preserveBalanceIds.add(String(localTx.destinationAccountId));
 }

 const ac=reconcileAccounts(
   accountsAdjustedForRemoteDeletes,
   withoutArchivedCloudAccounts(activeFromCloud,nextArchivedAccounts),
   {
     preserveBalanceIds,
     pendingAccountIds: pendingAccEdits,
     pendingDeleteIds: pendingAccDeletes,
   }
 );

 logger.info("FINANCE SYNCFROMCLOUD AFTER ACCOUNT RECONCILIATION");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE TRANSACTION DEDUP");

 const seenTransactionIds=new Set<string>();

 const uniqueTransactions=tx.transactions.filter(t=>{
  if(seenTransactionIds.has(t.id))return false;
  seenTransactionIds.add(t.id);
  return true;
 });

 logger.info("FINANCE SYNCFROMCLOUD AFTER TRANSACTION DEDUP");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE ASSET BUILD");

 const cloudAssets=(cloud.assets||[]).map(normalizeAsset);

 const mergeById=(local:any[],remote:any[],entityName?:string)=>{
  const edits=entityName?pendingEditByEntity.get(entityName.toLowerCase()):undefined;
  const deletes=entityName?pendingDeleteByEntity.get(entityName.toLowerCase()):undefined;
  const map=new Map<string,any>();

  for(const item of remote||[]){
    if(!item?.id)continue;
    const key=String(item.id);
    if(deletes?.has(key))continue;
    map.set(key,item);
  }

  for(const item of local||[]){
    if(!item?.id)continue;
    const key=String(item.id);
    if(deletes?.has(key))continue;
    const existing=map.get(key);
    if(!existing){
      if(!item.isDeleted)map.set(key,item);
    }else if(edits?.has(key)){
      map.set(key,item);
    }else{
      map.set(key,chooseLatest(item,existing));
    }
  }

  return [...map.values()].filter((item:any)=>!item?.isDeleted);
 };

 logger.info("FINANCE SYNCFROMCLOUD BEFORE FINAL STATE BUILD");

 const cloudBudgets=(cloud.budgets||[]).map((raw:any)=>normalizeBudget(raw));
 const cloudHoldings=(cloud.holdings||[]).map(normalizeHolding);
 const cloudRecurring=(cloud.recurring||[]).map(normalizeRecurring);
 const cloudInvestmentTxns=(cloud.investmentTransactions||[]).map(normalizeInvestmentTransaction);
 const cloudFixedDeposits=(cloud.fixedDeposits||[]).map(normalizeFixedDeposit);
 const cloudSavingsSweeps=(cloud.savingsSweeps||[]).map(normalizeSavingsSweep);
 const cloudDocuments=(cloud.documents||[]).map(normalizeDocument);

 if (
   getActiveUserId() !== syncStartUserId ||
   isDataResetInProgress() ||
   getDataResetGeneration() !== syncStartResetGen
 ) {
   return false;
 }

 const n={
  ...c,
  accounts:ac,
  archivedAccounts:nextArchivedAccounts,
  transactions:uniqueTransactions,
  assets:mergeById(c.assets,cloudAssets,"assets"),
  liabilities:mergeById(
    c.liabilities,
    (cloud.liabilities||[]).map(normalizeLiability),
    "liabilities"
  ),
  goals:mergeById(
    c.goals,
    (cloud.goals||[]).map(normalizeGoal),
    "goals"
  ),
  budgets:mergeById(c.budgets,cloudBudgets,"budgets"),
  holdings:mergeById(c.holdings,cloudHoldings,"holdings"),
  recurring:mergeById(c.recurring,cloudRecurring,"recurring"),
  investmentTransactions:mergeById(c.investmentTransactions||[],cloudInvestmentTxns,"investmentTransactions"),
  fixedDeposits:mergeById(c.fixedDeposits||[],cloudFixedDeposits,"fixedDeposits"),
  savingsSweeps:mergeById(c.savingsSweeps||[],cloudSavingsSweeps,"savingsSweeps"),
  documents:mergeById(c.documents||[],cloudDocuments,"documents"),
  ...(typeof cloud.userPreferences?.hide_balances === "boolean"
    ? { hideBalances: cloud.userPreferences.hide_balances }
    : {}),
 };

 logger.info("FINANCE SYNCFROMCLOUD AFTER FINAL STATE BUILD");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE STORE SET");

 set(n);

 logger.info("FINANCE SYNCFROMCLOUD AFTER STORE SET");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE PERSIST INVOCATION");

 try {
   await persist(n);
 } catch {
   logger.error("FINANCE CLOUD RECORDS COULD NOT BE SAVED LOCALLY");
   return false;
 }

 logger.info("FINANCE SYNCFROMCLOUD AFTER PERSIST INVOCATION");

 for(const localOnlyTransaction of tx.localOnly){

   logger.info("FINANCE LOCAL ONLY TRANSACTION BEFORE UPLOAD");

   void saveTransaction(
     localOnlyTransaction
   ).then((saved)=>{
     if(saved?.cloudId && saved.cloudId!==localOnlyTransaction.id){
       const current=get();
       const updatedTxs=current.transactions.map(item=>
         item.id===localOnlyTransaction.id?{...item,id:String(saved.cloudId)}:item
       );
       const reconciled={...current,transactions:updatedTxs};
       set(reconciled);
       void persist(reconciled);
     }
     logger.info("LOCAL ONLY TRANSACTION UPLOADED");

   }).catch(_error=>{

     logger.warn("LOCAL ONLY TRANSACTION UPLOAD FAILED");
     enqueueOfflineUpsertIfActive("transactions",localOnlyTransaction.id,localOnlyTransaction);

   });
 }

 return true;
},

addTransaction:async t=>{

 logger.info("FINANCE ADD TRANSACTION ENTERED");


 const c=get();

   if(!t?.accountId || !Number.isFinite(t.amount) || round2(t.amount) <= 0){
  logger.error("ADD TRANSACTION REJECTED: INVALID INPUT OR MISSING ACCOUNT");
  return false;
 }
   const sourceAccount=c.accounts.find(account=>account.id===t.accountId);
   const destinationAccount=t.destinationAccountId
     ? c.accounts.find(account=>account.id===t.destinationAccountId) : undefined;
   if(!sourceAccount || (t.type==="transfer" && (!destinationAccount || destinationAccount.id===sourceAccount.id)))return false;
   if(!isInrCurrency(t.currency) || !isInrCurrency(sourceAccount.currency) ||
      (t.type==="transfer" && !isInrCurrency(destinationAccount?.currency))){
    throw new Error("FinanceOS currently records transactions in INR. Convert the amount before recording it.");
   }

 const normalizedTx: Transaction = {
  ...t,
  amount: round2(t.amount),
 };

 if(
  normalizedTx.source==="recurring" &&
  normalizedTx.externalId
 ){
  const recurringAlreadyExists=
   c.transactions.some(
    x=>
     x.source==="recurring" &&
     x.externalId===normalizedTx.externalId
   );

  if(recurringAlreadyExists){
   logger.info("RECURRING TRANSACTION DUPLICATE SKIPPED");
   return false;
  }
 }

 const duplicate=normalizedTx.externalId
  ? c.transactions.some(x=>x.externalId===normalizedTx.externalId)
  : c.transactions.some(
    x=>
     !x.externalId &&
     x.accountId===normalizedTx.accountId &&
     x.amount===normalizedTx.amount &&
     x.type===normalizedTx.type &&
     x.category===normalizedTx.category &&
     Math.abs(+new Date(x.date)-+new Date(normalizedTx.date))<5000 &&
     (x.merchant||"").toLowerCase()===(normalizedTx.merchant||"").toLowerCase()
   );

 if(duplicate)return false;

 logger.info("FINANCE ADD TRANSACTION BEFORE LOCAL STATE");

 const accountsNext=applyTransactionToAccounts(
   c.accounts,
   normalizedTx
 );

 const n={
   ...c,
   accounts:accountsNext,
   transactions:[normalizedTx,...c.transactions]
 };

 set(n);
 void persist(n);
 saveChangedAccounts(c.accounts,accountsNext);

 // Sync to cloud asynchronously so UI transaction addition is instantaneous.
 const cloudSyncPromise = (async () => {
  try {
    logger.info("FINANCE ADD TRANSACTION BEFORE SAVE TRANSACTION");

    const saved = await saveTransaction(normalizedTx);
    if(saved?.cloudId && saved.cloudId !== normalizedTx.id){
      const current = get();
      const reconciledTx = current.transactions.map((item) =>
        item.id === normalizedTx.id ? { ...item, id: String(saved.cloudId) } : item
      );
      const reconciledState = { ...current, transactions: reconciledTx };
      set(reconciledState);
      void persist(reconciledState);
    }

    logger.info("FINANCE ADD TRANSACTION AFTER SAVE TRANSACTION");
  } catch(_error) {
    logger.error("SAVE TRANSACTION FAILED (ENQUEUING FOR SYNC)");
    try {
      if (get().transactions.some((item) => item.id === normalizedTx.id)) {
        await enqueueSync("transactions", normalizedTx.id, "upsert", normalizedTx);
      }
    } catch {
      // offline-safe fallback
    }
  }
 })();
 pendingTransactionSyncs.add(cloudSyncPromise);
 void cloudSyncPromise.finally(() => {
  pendingTransactionSyncs.delete(cloudSyncPromise);
 });
 return true;
},

updateTransaction:(id,p)=>{
  const c=get();

  const old=c.transactions.find(t=>t.id===id);

  if(!old)return;

  if(p.amount!==undefined && (!Number.isFinite(p.amount) || p.amount<0)){
    return;
  }

  const updated:Transaction={
    ...old,
    ...p,
    amount:p.amount!==undefined?round2(p.amount):old.amount,
    id:old.id
  };

  if(!updated.accountId)return;

  let accountsNext=applyTransactionToAccounts(c.accounts,old,-1);
  let archivedNext=applyTransactionToAccounts(c.archivedAccounts||[],old,-1);

  accountsNext=applyTransactionToAccounts(accountsNext,updated,1);
  archivedNext=applyTransactionToAccounts(archivedNext,updated,1);

  let liabilitiesNext=c.liabilities;
  const changedLiabilities: Liability[] = [];
  if(old.type==="liability_payment"){
    const targetLiability=liabilitiesNext.find(
      l=>l.name===old.merchant || old.note===`Payment toward ${l.name}`
    );
    if(targetLiability){
      const cap=targetLiability.originalAmount>0?targetLiability.originalAmount:Number.MAX_SAFE_INTEGER;
      const restoredAmount=Math.min(cap,round2(targetLiability.outstandingAmount+old.amount));
      liabilitiesNext=patch(liabilitiesNext,targetLiability.id,{outstandingAmount:restoredAmount});
      const restoredItem=liabilitiesNext.find(x=>x.id===targetLiability.id);
      if(restoredItem)changedLiabilities.push(restoredItem);
    }
  }
  if(updated.type==="liability_payment"){
    const targetLiability=liabilitiesNext.find(
      l=>l.name===updated.merchant || updated.note===`Payment toward ${l.name}`
    );
    if(targetLiability){
      const reducedAmount=Math.max(0,round2(targetLiability.outstandingAmount-updated.amount));
      liabilitiesNext=patch(liabilitiesNext,targetLiability.id,{outstandingAmount:reducedAmount});
      const reducedItem=liabilitiesNext.find(x=>x.id===targetLiability.id);
      if(reducedItem){
        const idx=changedLiabilities.findIndex(x=>x.id===reducedItem.id);
        if(idx>=0)changedLiabilities[idx]=reducedItem;
        else changedLiabilities.push(reducedItem);
      }
    }
  }

  const n={
    ...c,
    accounts:accountsNext,
    archivedAccounts:archivedNext,
    liabilities:liabilitiesNext,
    transactions:c.transactions.map(t=>t.id===id?updated:t)
  };

  set(n);
  void persist(n);
  saveChangedAccounts([...c.accounts,...(c.archivedAccounts||[])],[...accountsNext,...archivedNext]);
  for(const liab of changedLiabilities){
    void saveLiability(liab).catch(()=>{
      enqueueOfflineUpsertIfActive("liabilities",liab.id,liab);
    });
  }
  void saveTransaction(updated).catch(()=>{
    enqueueOfflineUpsertIfActive("transactions",updated.id,updated);
  });
},

deleteTransaction:id=>{
  const c=get();

  const old=c.transactions.find(t=>t.id===id);

  if(!old)return;

  const accountsNext=applyTransactionToAccounts(c.accounts,old,-1);
  const archivedNext=applyTransactionToAccounts(c.archivedAccounts||[],old,-1);

  let liabilitiesNext=c.liabilities;
  let restoredLiability:Liability|undefined;
  if(old.type==="liability_payment"){
    const targetLiability=c.liabilities.find(
      l=>l.name===old.merchant || old.note===`Payment toward ${l.name}`
    );
    if(targetLiability){
      const cap=targetLiability.originalAmount>0?targetLiability.originalAmount:Number.MAX_SAFE_INTEGER;
      const restoredAmount=Math.min(cap,round2(targetLiability.outstandingAmount+old.amount));
      liabilitiesNext=patch(c.liabilities,targetLiability.id,{outstandingAmount:restoredAmount});
      restoredLiability=liabilitiesNext.find(x=>x.id===targetLiability.id);
    }
  }

  let savingsSweepsNext = c.savingsSweeps || [];
  let deletedSweep: MonthlySavingsSweep | undefined;
  let updatedSweep: MonthlySavingsSweep | undefined;
  if (old.type === "transfer" && old.category === "Savings Sweep") {
    const sweepMonthSource = `${old.note || ""} ${old.merchant || ""}`;
    const match = sweepMonthSource.match(/(?:\bfor\s+|\()(\d{4}-\d{2})\)?/);
    if (match?.[1]) {
      deletedSweep = savingsSweepsNext.find((s) => s.month === match[1]);
      if (deletedSweep) updatedSweep = removeSweepContribution(
        deletedSweep, old, c.transactions.filter(tx=>tx.id!==old.id)
      ) || undefined;
      savingsSweepsNext = savingsSweepsNext.flatMap(s =>
        s.month !== match[1] ? [s] : updatedSweep ? [updatedSweep] : []
      );
    }
  }

  const n={
    ...c,
    accounts:accountsNext,
    archivedAccounts:archivedNext,
    liabilities:liabilitiesNext,
    savingsSweeps:savingsSweepsNext,
    transactions:c.transactions.filter(
      t=>t.id!==id
    )
  };

  set(n);

  void persist(n);

  saveChangedAccounts([...c.accounts,...(c.archivedAccounts||[])],[...accountsNext,...archivedNext]);
  if(restoredLiability){
    void saveLiability(restoredLiability).catch(()=>{
      enqueueOfflineUpsertIfActive("liabilities",restoredLiability!.id,restoredLiability);
    });
  }
  if(updatedSweep){
    void saveSavingsSweep(updatedSweep).catch(()=>
      enqueueOfflineSync("savings_sweeps",updatedSweep!.id,"upsert",updatedSweep)
    );
  } else if(deletedSweep){
    void deleteCloudSavingsSweep(deletedSweep.id, deletedSweep.month).catch(()=>{
      enqueueOfflineSync("savings_sweeps",deletedSweep!.id,"delete",{id:deletedSweep!.id,month:deletedSweep!.month});
    });
  }

  void deleteCloudTransaction(id).catch(()=>{
    logger.warn("Cloud transaction delete failed");
    enqueueOfflineSync("transactions",id,"delete",{id});
  });
},

deleteTransactionsBatch:(ids:string[])=>{
  const idSet=new Set(ids);
  if(!idSet.size)return;
  const c=get();
  const targets=c.transactions.filter(t=>idSet.has(t.id));
  if(!targets.length)return;

  let accountsNext=c.accounts;
  let archivedNext=c.archivedAccounts||[];
  let liabilitiesNext=c.liabilities;
  let savingsSweepsNext=c.savingsSweeps||[];
  const changedLiabilityIds=new Set<string>();
  const changedSweeps = new Map<string, MonthlySavingsSweep | null>();

  for(const old of targets){
    accountsNext=applyTransactionToAccounts(accountsNext,old,-1);
    archivedNext=applyTransactionToAccounts(archivedNext,old,-1);
    if(old.type==="liability_payment"){
      const targetLiability=liabilitiesNext.find(
        l=>l.name===old.merchant || old.note===`Payment toward ${l.name}`
      );
      if(targetLiability){
        const cap=targetLiability.originalAmount>0?targetLiability.originalAmount:Number.MAX_SAFE_INTEGER;
        const restoredAmount=Math.min(cap,round2(targetLiability.outstandingAmount+old.amount));
        liabilitiesNext=patch(liabilitiesNext,targetLiability.id,{outstandingAmount:restoredAmount});
        changedLiabilityIds.add(targetLiability.id);
      }
    }
    if(old.type==="transfer" && old.category==="Savings Sweep"){
      const sweepMonthSource=`${old.note||""} ${old.merchant||""}`;
      const match=sweepMonthSource.match(/(?:\bfor\s+|\()(\d{4}-\d{2})\)?/);
      if(match?.[1]){
        const sw=savingsSweepsNext.find(s=>s.month===match[1]);
        if(sw) {
          const remaining=removeSweepContribution(sw,old,c.transactions.filter(tx=>!idSet.has(tx.id)));
          changedSweeps.set(sw.id,remaining);
          savingsSweepsNext=savingsSweepsNext.flatMap(s=>s.id!==sw.id?[s]:remaining?[remaining]:[]);
        }
      }
    }
  }

  const n={
    ...c,
    accounts:accountsNext,
    archivedAccounts:archivedNext,
    liabilities:liabilitiesNext,
    savingsSweeps:savingsSweepsNext,
    transactions:c.transactions.filter(t=>!idSet.has(t.id))
  };

  set(n);
  void persist(n);
  saveChangedAccounts([...c.accounts,...(c.archivedAccounts||[])],[...accountsNext,...archivedNext]);
  for(const lid of changedLiabilityIds){
    const liab=liabilitiesNext.find(l=>l.id===lid);
    if(liab){
      void saveLiability(liab).catch(()=>{
        enqueueOfflineUpsertIfActive("liabilities",liab.id,liab);
      });
    }
  }
  for(const [id,sw] of changedSweeps){
    if (sw) {
      void saveSavingsSweep(sw).catch(()=>enqueueOfflineSync("savings_sweeps",id,"upsert",sw));
    } else {
      const previous=c.savingsSweeps.find(s=>s.id===id);
      void deleteCloudSavingsSweep(id,previous?.month).catch(()=>
        enqueueOfflineSync("savings_sweeps",id,"delete",{id,month:previous?.month})
      );
    }
  }
  for(const old of targets){
    void deleteCloudTransaction(old.id).catch(()=>{
      enqueueOfflineSync("transactions",old.id,"delete",{id:old.id});
    });
  }
},

updateTransactionsBatch:(ids:string[],p:Partial<Transaction>)=>{
  const idSet=new Set(ids);
  if(!idSet.size)return;
  if(p.amount!==undefined && (!Number.isFinite(p.amount) || p.amount<0))return;

  const c=get();
  let accountsNext=c.accounts;
  let archivedNext=c.archivedAccounts||[];
  const updatedList: Transaction[]=[];
  const nextTransactions=c.transactions.map(old=>{
    if(!idSet.has(old.id))return old;
    const updated: Transaction={
      ...old,
      ...p,
      amount:p.amount!==undefined?round2(p.amount):old.amount,
      id:old.id,
    };
    if(!updated.accountId)return old;
    accountsNext=applyTransactionToAccounts(accountsNext,old,-1);
    archivedNext=applyTransactionToAccounts(archivedNext,old,-1);
    accountsNext=applyTransactionToAccounts(accountsNext,updated,1);
    archivedNext=applyTransactionToAccounts(archivedNext,updated,1);
    updatedList.push(updated);
    return updated;
  });

  if(!updatedList.length)return;

  const n={
    ...c,
    accounts:accountsNext,
    archivedAccounts:archivedNext,
    transactions:nextTransactions,
  };
  set(n);
  void persist(n);
  saveChangedAccounts([...c.accounts,...(c.archivedAccounts||[])],[...accountsNext,...archivedNext]);
  for(const updated of updatedList){
    void saveTransaction(updated).catch(()=>{
      enqueueOfflineUpsertIfActive("transactions",updated.id,updated);
    });
  }
},

refreshTransactions:async()=>{
  try{
    if (isDataResetInProgress()) return;
    const startResetGen = getDataResetGeneration();

    logger.info("FINANCE REFRESH TRANSACTIONS ENTERED");

    logger.info("FINANCE REFRESH BEFORE SUPABASE IMPORT");

    const {supabase}=await import("./supabase");

    logger.info("FINANCE REFRESH AFTER SUPABASE IMPORT");

    if(!supabase){
      logger.info("TRANSACTION REFRESH SKIPPED: SUPABASE NOT CONFIGURED");
      return;
    }

    logger.info("FINANCE REFRESH BEFORE GET SESSION");

    let sessionResult;

    try {

      const sessionPromise =
        supabase.auth.getSession();

      logger.info("FINANCE REFRESH GET SESSION PROMISE CREATED");

      const sessionTimeout = new Promise<never>((_, reject) => {

        setTimeout(() => {

          reject(
            new Error(
              "FINANCE GET SESSION TIMEOUT AFTER 10000MS"
            )
          );

        }, 10000);

      });

      sessionResult =
        await Promise.race([
          sessionPromise,
          sessionTimeout
        ]);

      logger.info("FINANCE REFRESH AFTER GET SESSION");

    } catch(error) {

      logger.error("FINANCE REFRESH GET SESSION FAILED");

      throw error;
    }

    const {
      data,
      error
    } = sessionResult;

    if(error){

      logger.warn("FINANCE REFRESH GET SESSION RETURNED ERROR");

      return;
    }

    if(!data?.session){

      logger.info("TRANSACTION REFRESH SKIPPED: NO AUTH SESSION");

      return;
    }

    const cloud=await pullAll(data.session.user.id);

    if(!cloud){
      logger.warn("TRANSACTION REFRESH NO CLOUD DATA");
      return;
    }

    if (isDataResetInProgress() || getDataResetGeneration() !== startResetGen) {
      return;
    }

    await get().syncFromCloud(cloud);

  }catch(_error){
    logger.error("TRANSACTION REFRESH FAILED");
  }
},

refreshAccounts:async()=>{
  try{
    if (isDataResetInProgress()) return;
    const startResetGen = getDataResetGeneration();
    const cloud=await pullAll();

    if(!cloud || isDataResetInProgress() || getDataResetGeneration() !== startResetGen)return;

    const current=get();

    const localAccounts=
      Array.isArray(current.accounts)
        ? current.accounts
        : [];

    const cloudAccounts=
      Array.isArray(cloud.accounts)
        ? withoutArchivedCloudAccounts(
            cloud.accounts.map(normalizeAccount).filter((a:any)=>!a.isDeleted && !a.archived),
            current.archivedAccounts||[]
          )
        : [];

    const mergedAccounts=
      reconcileAccounts(
        localAccounts,
        cloudAccounts
      );

    const n={
      ...current,
      accounts:mergedAccounts
    };

    set(n);
    void persist(n);

  }catch(_error){
    logger.warn("Account refresh failed");
  }
},

addAccount:a=>{
  const c=get();

  const n={
    ...c,
    accounts:[...c.accounts,a]
  };

  set(n);
  void persist(n);

  void saveAccount(a)
    .then(cloudAccount=>{
      if(!cloudAccount?.cloudId)return;

      if(cloudAccount.cloudId===a.id)return;

      const current=get();
      const reconciled=remapAccountReferences(current, a.id, String(cloudAccount.cloudId));

      set(reconciled);
      void persist(reconciled);

      logger.info("ACCOUNT CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud account save failed");
      enqueueOfflineUpsertIfActive("accounts",a.id,a);
    });
},

updateAccount:(id,p)=>{
  const c=get();
  const account=c.accounts.find(x=>x.id===id);

  if(!account)return;

  const updated={
    ...account,
    ...p,
    id:account.id
  };

  const n={
    ...c,
    accounts:patch(c.accounts,id,p)
  };

  set(n);
  void persist(n);

  void saveAccount(updated)
    .then(cloudAccount=>{
      if(!cloudAccount?.cloudId)return;

      if(cloudAccount.cloudId===updated.id)return;

      const current=get();
      const reconciled=remapAccountReferences(current, updated.id, String(cloudAccount.cloudId));

      set(reconciled);
      void persist(reconciled);

      logger.info("ACCOUNT CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud account update failed");
      enqueueOfflineUpsertIfActive("accounts",updated.id,updated);
    });
},

deleteAccount:id=>{
  const c=get();
  const account=c.accounts.find(x=>x.id===id);

  if(!account)return false;

  const hasLedgerReferences=c.transactions.some(
    transaction=>transaction.accountId===id||transaction.destinationAccountId===id
  );
  const hasRecurringReferences=c.recurring.some(rule=>rule.accountId===id);
  const hasSweepReferences=(c.savingsSweeps||[]).some(sweep=>sweep.destinationAccountId===id) ||
    c.savingsSweepSourceAccountId===id || c.savingsSweepDestinationAccountId===id;

  if(hasLedgerReferences||hasRecurringReferences||hasSweepReferences)return false;

  const n={
    ...c,
    accounts:c.accounts.filter(x=>x.id!==id)
  };

  set(n);
  void persist(n);

  void deleteCloudAccount(id, {
    name: account.name,
    type: account.type,
    institution: account.institution,
  }).catch(_error=>{
    logger.warn("Cloud account delete failed");
    enqueueOfflineSync("accounts",id,"delete",{
      id,
      name: account.name,
      type: account.type,
      institution: account.institution,
    });
  });
  return true;
},
archiveAccount:id=>{
  const c=get();
  const account=c.accounts.find(item=>item.id===id);
  if(!account)return false;

  const hasRecurringReferences=c.recurring.some(rule=>rule.accountId===id);
  const hasSweepReferences=(c.savingsSweeps||[]).some(sweep=>sweep.destinationAccountId===id) ||
    c.savingsSweepSourceAccountId===id || c.savingsSweepDestinationAccountId===id;
  if(hasRecurringReferences||hasSweepReferences)return false;

  const archivedAccount = { ...account, archived: true };
  const hiddenAccountBalanceIds=c.hiddenAccountBalanceIds.filter(accountId=>accountId!==id);
  const n={
    ...c,
    accounts:c.accounts.filter(item=>item.id!==id),
    archivedAccounts:[...(c.archivedAccounts||[]).filter(item=>item.id!==id),archivedAccount],
    hiddenAccountBalanceIds,
  };
  set(n);
  void AsyncStorage.setItem(getHiddenAccountBalancesKey(),JSON.stringify(hiddenAccountBalanceIds)).catch(()=>{});
  void persist(n);
  void saveAccount(archivedAccount).catch(()=>{
    enqueueOfflineSync("accounts",archivedAccount.id,"upsert",archivedAccount);
  });
  return true;
},
restoreAccount:id=>{
  const c=get();
  const account=(c.archivedAccounts||[]).find(item=>item.id===id);
  if(!account||c.accounts.some(item=>item.id===id))return false;
  const restoredAccount = { ...account, archived: false };
  const n={
    ...c,
    accounts:[...c.accounts,restoredAccount],
    archivedAccounts:c.archivedAccounts.filter(item=>item.id!==id),
  };
  set(n);
  void persist(n);
  void saveAccount(restoredAccount).catch(()=>{
    enqueueOfflineUpsertIfActive("accounts",restoredAccount.id,restoredAccount);
  });
  return true;
},
addAsset:a=>{
  const c=get();

  const n={
    ...c,
    assets:[...c.assets,a]
  };

  set(n);
  void persist(n);

  void saveAsset(a)
    .then(cloudAsset=>{
      if(!cloudAsset?.cloudId)return;
      if(cloudAsset.cloudId===a.id)return;

      const current=get();

      const assets=current.assets.map(item=>
        item.id===a.id
          ?{...item,id:String(cloudAsset.cloudId)}
          :item
      );

      const reconciled={...current,assets};

      set(reconciled);
      void persist(reconciled);

      logger.info("ASSET CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud asset save failed");
      enqueueOfflineUpsertIfActive("assets",a.id,a);
    });
},

updateAsset:(id,p)=>{
  const c=get();
  const asset=c.assets.find(
    x=>x.id===id
  );

  if(!asset)return;

  const updated={
    ...asset,
    ...p,
    id:asset.id
  };

  const n={
    ...c,
    assets:patch(
      c.assets,
      id,
      p
    )
  };

  set(n);
  void persist(n);

  void saveAsset(updated)
    .then(cloudAsset=>{
      if(!cloudAsset?.cloudId)return;
      if(cloudAsset.cloudId===updated.id)return;

      const current=get();

      const assets=current.assets.map(item=>
        item.id===updated.id
          ?{...item,id:String(cloudAsset.cloudId)}
          :item
      );

      const reconciled={...current,assets};

      set(reconciled);
      void persist(reconciled);

      logger.info("ASSET CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud asset update failed");
      enqueueOfflineUpsertIfActive("assets",updated.id,updated);
    });
},

deleteAsset:id=>{
  const c=get();
  const asset=c.assets.find(
    x=>x.id===id
  );

  if(!asset)return;

  const n={
    ...c,
    assets:c.assets.filter(
      x=>x.id!==id
    )
  };

  set(n);
  void persist(n);

  void deleteCloudAsset(id).catch(_error=>{
    logger.warn("Cloud asset delete failed");
    enqueueOfflineSync("assets",id,"delete",{id});
  });
},
addLiability:a=>{
  const c=get();

  const n={
    ...c,
    liabilities:[...c.liabilities,a]
  };

  set(n);
  void persist(n);

  void saveLiability(a)
    .then(cloudLiability=>{
      if(!cloudLiability?.cloudId)return;
      if(cloudLiability.cloudId===a.id)return;

      const current=get();

      const liabilities=current.liabilities.map(item=>
        item.id===a.id
          ?{...item,id:String(cloudLiability.cloudId)}
          :item
      );

      const reconciled={...current,liabilities};

      set(reconciled);
      void persist(reconciled);

      logger.info("LIABILITY CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud liability save failed");
      enqueueOfflineUpsertIfActive("liabilities",a.id,a);
    });
},

updateLiability:(id,p)=>{
  const c=get();
  const liability=c.liabilities.find(x=>x.id===id);

  if(!liability)return;

  const updated={
    ...liability,
    ...p,
    id:liability.id
  };

  const n={
    ...c,
    liabilities:patch(c.liabilities,id,p)
  };

  set(n);
  void persist(n);

  void saveLiability(updated)
    .then(cloudLiability=>{
      if(!cloudLiability?.cloudId)return;
      if(cloudLiability.cloudId===updated.id)return;

      const current=get();

      const liabilities=current.liabilities.map(item=>
        item.id===updated.id
          ?{...item,id:String(cloudLiability.cloudId)}
          :item
      );

      const reconciled={...current,liabilities};

      set(reconciled);
      void persist(reconciled);

      logger.info("LIABILITY CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud liability update failed");
      enqueueOfflineUpsertIfActive("liabilities",updated.id,updated);
    });
},

deleteLiability:id=>{
  const c=get();
  const liability=c.liabilities.find(x=>x.id===id);

  if(!liability)return;

  const n={
    ...c,
    liabilities:c.liabilities.filter(x=>x.id!==id)
  };

  set(n);
  void persist(n);

  void deleteCloudLiability(id).catch(_error=>{
    logger.warn("Cloud liability delete failed");
    enqueueOfflineSync("liabilities",id,"delete",{id});
  });
},
addGoal:a=>{
  const c=get();
  const n={
    ...c,
    goals:[...c.goals,a]
  };

  set(n);
  void persist(n);

  void saveGoal(a)
    .then(cloudGoal=>{
      if(!cloudGoal?.cloudId)return;
      if(cloudGoal.cloudId===a.id)return;

      const current=get();

      const goals=current.goals.map(item=>
        item.id===a.id
          ?{...item,id:String(cloudGoal.cloudId)}
          :item
      );

      const reconciled={...current,goals};

      set(reconciled);
      void persist(reconciled);

      logger.info("GOAL CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud goal save failed");
      enqueueOfflineUpsertIfActive("goals",a.id,a);
    });
},

updateGoal:(id,p)=>{
  const c=get();
  const goal=c.goals.find(x=>x.id===id);

  if(!goal)return;

  const updated={
    ...goal,
    ...p,
    id:goal.id
  };

  const n={
    ...c,
    goals:patch(c.goals,id,p)
  };

  set(n);
  void persist(n);

  void saveGoal(updated)
    .then(cloudGoal=>{
      if(!cloudGoal?.cloudId)return;
      if(cloudGoal.cloudId===updated.id)return;

      const current=get();

      const goals=current.goals.map(item=>
        item.id===updated.id
          ?{...item,id:String(cloudGoal.cloudId)}
          :item
      );

      const reconciled={...current,goals};

      set(reconciled);
      void persist(reconciled);

      logger.info("GOAL CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud goal update failed");
      enqueueOfflineUpsertIfActive("goals",updated.id,updated);
    });
},

deleteGoal:id=>{
  const c=get();
  const goal=c.goals.find(x=>x.id===id);

  if(!goal)return;

  const n={
    ...c,
    goals:c.goals.filter(x=>x.id!==id)
  };

  set(n);
  void persist(n);

  void deleteCloudGoal(id).catch(_error=>{
    logger.warn("Cloud goal delete failed");
    enqueueOfflineSync("goals",id,"delete",{id});
  });
},
addBudget:b=>{
  const c=get();

  const n={
    ...c,
    budgets:[...c.budgets,b]
  };

  set(n);
  void persist(n);

  void saveBudget(b)
    .then(cloudBudget=>{
      if(!cloudBudget?.cloudId)return;

      if(cloudBudget.cloudId===b.id)return;

      const current=get();

      const budgets=current.budgets.map(item=>
        item.id===b.id
          ?{
              ...item,
              id:String(cloudBudget.cloudId)
            }
          :item
      );

      const reconciled={
        ...current,
        budgets
      };

      set(reconciled);
      void persist(reconciled);

      logger.info("BUDGET CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud budget save failed");
      enqueueOfflineUpsertIfActive("budgets",b.id,b);
    });
},

updateBudget:(id,p)=>{
  const c=get();
  const budget=c.budgets.find(x=>x.id===id);

  if(!budget)return;

  const updated={
    ...budget,
    ...p,
    id:budget.id
  };

  const n={
    ...c,
    budgets:patch(c.budgets,id,p)
  };

  set(n);
  void persist(n);

  void saveBudget(updated)
    .then(cloudBudget=>{
      if(!cloudBudget?.cloudId)return;

      if(cloudBudget.cloudId===updated.id)return;

      const current=get();

      const budgets=current.budgets.map(item=>
        item.id===updated.id
          ?{
              ...item,
              id:String(cloudBudget.cloudId)
            }
          :item
      );

      const reconciled={
        ...current,
        budgets
      };

      set(reconciled);
      void persist(reconciled);

      logger.info("BUDGET CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud budget update failed");
      enqueueOfflineUpsertIfActive("budgets",updated.id,updated);
    });
},

deleteBudget:id=>{
  const c=get();
  const budget=c.budgets.find(x=>x.id===id);

  if(!budget)return;

  const n={
    ...c,
    budgets:c.budgets.filter(
      x=>x.id!==id
    )
  };

  set(n);
  void persist(n);

  void deleteCloudBudget(id).catch(_error=>{
    logger.warn("Cloud budget delete failed");
    enqueueOfflineSync("budgets",id,"delete",{id});
  });
},
addHolding:h=>{
  const c=get();

  const n={
    ...c,
    holdings:[...c.holdings,h]
  };

  set(n);
  void persist(n);

  void saveHolding(h)
    .then(cloudHolding=>{
      if(!cloudHolding?.cloudId)return;
      if(cloudHolding.cloudId===h.id)return;

      const current=get();

      const holdings=current.holdings.map(item=>
        item.id===h.id
          ?{...item,id:String(cloudHolding.cloudId)}
          :item
      );

      const reconciled={...current,holdings};

      set(reconciled);
      void persist(reconciled);

      logger.info("HOLDING CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud holding save failed");
      enqueueOfflineUpsertIfActive("holdings",h.id,h);
    });
},

updateHolding:(id,p)=>{
  const c=get();
  const holding=c.holdings.find(x=>x.id===id);

  if(!holding)return;

  const updated={
    ...holding,
    ...p,
    id:holding.id
  };

  const n={
    ...c,
    holdings:patch(c.holdings,id,p)
  };

  set(n);
  void persist(n);

  void saveHolding(updated)
    .then(cloudHolding=>{
      if(!cloudHolding?.cloudId)return;
      if(cloudHolding.cloudId===updated.id)return;

      const current=get();

      const holdings=current.holdings.map(item=>
        item.id===updated.id
          ?{...item,id:String(cloudHolding.cloudId)}
          :item
      );

      const reconciled={...current,holdings};

      set(reconciled);
      void persist(reconciled);

      logger.info("HOLDING CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud holding update failed");
      enqueueOfflineUpsertIfActive("holdings",updated.id,updated);
    });
},

deleteHolding:id=>{
  const c=get();
  const orphanedTxns=(c.investmentTransactions||[]).filter(t=>t.holdingId===id);

  const n={
    ...c,
    holdings:c.holdings.filter(
      x=>x.id!==id
    ),
    investmentTransactions:(c.investmentTransactions||[]).filter(
      t=>t.holdingId!==id
    ),
  };

  set(n);
  void persist(n);

  for(const tx of orphanedTxns){
    void deleteCloudInvestmentTransaction(tx.id).catch(()=>{
      enqueueOfflineSync("investmentTransactions",tx.id,"delete",{id:tx.id});
    });
  }

  void deleteCloudHolding(id).catch(_error=>{
    logger.warn("Cloud holding delete failed");
    enqueueOfflineSync("holdings",id,"delete",{id});
  });
},
addSnapshot:s=>{const c=get(),n={...c,snapshots:[...c.snapshots,s]};set(n);void persist(n);},
addFixedDeposit:fd=>{
  const c=get();
  const n={...c,fixedDeposits:[...(c.fixedDeposits||[]),fd]};
  set(n);
  void persist(n);
  void saveFixedDeposit(fd)
    .then(cloudFd=>{
      if(!cloudFd?.cloudId||cloudFd.cloudId===fd.id)return;
      const current=get();
      const fixedDeposits=(current.fixedDeposits||[]).map(item=>item.id===fd.id?{...item,id:String(cloudFd.cloudId)}:item);
      const reconciled={...current,fixedDeposits};
      set(reconciled);
      void persist(reconciled);
    })
    .catch(()=>{
      enqueueOfflineUpsertIfActive("fixedDeposits",fd.id,fd);
    });
},
updateFixedDeposit:(id,p)=>{
  const c=get();
  const existing=(c.fixedDeposits||[]).find(x=>x.id===id);
  const updated=existing?{...existing,...p,id:existing.id}:null;
  const n={...c,fixedDeposits:patch(c.fixedDeposits||[],id,p)};
  set(n);
  void persist(n);
  if(updated){
    void saveFixedDeposit(updated).catch(()=>{
      enqueueOfflineUpsertIfActive("fixedDeposits",updated.id,updated);
    });
  }
},
deleteFixedDeposit:id=>{
  const c=get();
  const n={...c,fixedDeposits:(c.fixedDeposits||[]).filter(x=>x.id!==id)};
  set(n);
  void persist(n);
  void deleteCloudFixedDeposit(id).catch(()=>{
    enqueueOfflineSync("fixedDeposits",id,"delete",{id});
  });
},
setSavingsSweepAccounts:async(sourceAccountId,destinationAccountId)=>{
  const c=get();
  const hasValidPair = Boolean(sourceAccountId && destinationAccountId && sourceAccountId !== destinationAccountId);
  const n={
    ...c,
    savingsSweepSourceAccountId:hasValidPair?sourceAccountId:null,
    savingsSweepDestinationAccountId:hasValidPair?destinationAccountId:null,
    // Saving or changing accounts must not silently turn automation on.
    savingsSweepEnabledFromMonth:hasValidPair?c.savingsSweepEnabledFromMonth:null,
  };
  set(n);
  await persist(n);
},
setSavingsSweepEnabled:async(enabled)=>{
  const c=get();
  let enabledFromMonth:string|null=null;
  if(enabled){
    const source=c.accounts.find(account=>account.id===c.savingsSweepSourceAccountId);
    const destination=c.accounts.find(account=>account.id===c.savingsSweepDestinationAccountId);
    const allowedAccountTypes=new Set(["bank","cash","wallet"]);
    if(!source||!destination||source.id===destination.id||!allowedAccountTypes.has(source.type)||!allowedAccountTypes.has(destination.type)){
      return false;
    }
    const now=new Date();
    enabledFromMonth=c.savingsSweepEnabledFromMonth||`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  }
  const n={...c,savingsSweepEnabledFromMonth:enabledFromMonth};
  set(n);
  await persist(n);
  return true;
},
sweepBudgetToSavings:async(monthDate=new Date(),targetAccountId?:string,sourceAccountId?:string)=>{
  const c=get();
  const d=monthDate instanceof Date?monthDate:new Date(monthDate);
  if(!Number.isFinite(d.getTime())){
    return {success:false,totalSwept:0,count:0,message:"The selected budget month is invalid."};
  }
  const monthKey=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;

  const previousSweep=(c.savingsSweeps||[]).find(s=>s.month===monthKey);

  const sourceId=sourceAccountId||c.savingsSweepSourceAccountId||undefined;
  const destinationId=targetAccountId||c.savingsSweepDestinationAccountId||undefined;
  if(!sourceId||!destinationId){
    return {success:false,totalSwept:0,count:0,message:"Choose a funding account and a Savings account in Savings settings before transferring."};
  }
  if(sourceId===destinationId){
    return {success:false,totalSwept:0,count:0,message:"Choose different funding and Savings accounts."};
  }

  const source=c.accounts.find(a=>a.id===sourceId);
  const destination=c.accounts.find(a=>a.id===destinationId);
  if (previousSweep && previousSweep.destinationAccountId!==destinationId) {
    return {success:false,totalSwept:0,count:0,message:"Use the original destination for this month's remaining sweep."};
  }
  const allowedAccountTypes=new Set(["bank","cash","wallet"]);
  if(!source||!destination||!allowedAccountTypes.has(source.type)||!allowedAccountTypes.has(destination.type)){
    return {success:false,totalSwept:0,count:0,message:"The selected accounts are unavailable or cannot receive an internal transfer."};
  }
  let available=Math.max(0,source.balance);
  const breakdown=calculateSavingsSweepBreakdown(c.budgets||[],c.transactions,d)
    .map(line=>{
      const already=(previousSweep?.breakdown||[])
        .filter(item=>normalizeBudgetCategoryKey(item.category)===normalizeBudgetCategoryKey(line.category))
        .reduce((sum,item)=>sum+item.unspentAmount,0);
      const amount=round2(Math.min(available,Math.max(0,line.unspentAmount-already)));
      available=round2(available-amount);
      return {...line,unspentAmount:amount};
    }).filter(line=>line.unspentAmount>0);
  const totalSwept=breakdown.reduce((sum,line)=>sum+line.unspentAmount,0);
  if(totalSwept<=0||breakdown.length===0){
    return {
      success:false,
      totalSwept:0,
      count:0,
      message:source.balance<=0
        ? `No available balance in ${source.name} to transfer.`
        : `No savings-directed budget surplus available for ${monthKey}. Carry-forward budgets are excluded.`
    };
  }

  const sweepTx:Transaction={
    id:createId(),
    accountId:source.id,
    destinationAccountId:destination.id,
    amount:totalSwept,
    type:"transfer",
    category:"Savings Sweep",
    merchant:"Month-End Budget Rollover",
    note:`Month-end budget transfer for ${monthKey} (${breakdown.length} savings-directed categories)`,
    tags:[`sweep-detail:${JSON.stringify(breakdown)}`],
    date:new Date().toISOString(),
    source:"manual"
  };

  const sweepRecord:MonthlySavingsSweep={
    id:previousSweep?.id||createId(),
    month:monthKey,
    sweptAt:new Date().toISOString(),
    totalSwept:round2((previousSweep?.totalSwept||0)+totalSwept),
    breakdown:[...(previousSweep?.breakdown||[]),...breakdown],
    destinationAccountId:destination.id
  };

  const nextAccounts=applyTransactionToAccounts(c.accounts,sweepTx);
  const nextTransactions=[sweepTx,...c.transactions];
  const nextSweeps=[sweepRecord,...(c.savingsSweeps||[]).filter(s=>s.id!==sweepRecord.id)];

  const n={
    ...c,
    accounts:nextAccounts,
    transactions:nextTransactions,
    savingsSweeps:nextSweeps
  };

  set(n);
  await persist(n);

  saveChangedAccounts(c.accounts,nextAccounts);
  void saveTransaction(sweepTx).catch(()=>{
    logger.warn("Savings transfer cloud save failed");
    enqueueOfflineSync("transactions",sweepTx.id,"upsert",sweepTx);
  });
  void saveSavingsSweep(sweepRecord).catch(()=>{
    enqueueOfflineSync("savingsSweeps",sweepRecord.id,"upsert",sweepRecord);
  });

  return {
    success:true,
    totalSwept,
    count:breakdown.length,
    message:`Transferred ₹${totalSwept.toLocaleString("en-IN")} from ${source.name} to ${destination.name}.${totalSwept < calculateSavingsSweepBreakdown(c.budgets||[],c.transactions,d).reduce((sum,line)=>sum+line.unspentAmount,0) ? " The transfer was limited to the source account balance." : ""}`
  };
},
exportJSON:()=>JSON.stringify({schemaVersion:2,exportedAt:new Date().toISOString(),accounts:get().accounts,archivedAccounts:get().archivedAccounts,transactions:get().transactions,assets:get().assets,liabilities:get().liabilities,goals:get().goals,budgets:get().budgets,holdings:get().holdings,recurring:get().recurring,snapshots:get().snapshots,investmentTransactions:get().investmentTransactions,documents:get().documents,alerts:get().alerts,fixedDeposits:get().fixedDeposits,savingsSweeps:get().savingsSweeps,savingsSweepSourceAccountId:get().savingsSweepSourceAccountId,savingsSweepDestinationAccountId:get().savingsSweepDestinationAccountId,savingsSweepEnabledFromMonth:get().savingsSweepEnabledFromMonth}),
exportCSV:()=>transactionsToCSV(get().transactions),
addDocument:d=>{
  const c=get();

  const n={
    ...c,
    documents:[
      ...c.documents,
      d
    ]
  };

  set(n);
  void persist(n);
  void saveDocument(d)
    .then(cloudDoc=>{
      if(!cloudDoc?.cloudId||cloudDoc.cloudId===d.id)return;
      const current=get();
      const documents=current.documents.map(item=>item.id===d.id?{...item,id:String(cloudDoc.cloudId)}:item);
      const reconciled={...current,documents};
      set(reconciled);
      void persist(reconciled);
    })
    .catch(()=>{
      enqueueOfflineUpsertIfActive("documents",d.id,d);
    });
},

updateDocument:(id,p)=>{
  const c=get();

  const existing=c.documents.find(
    x=>x.id===id
  );

  if(!existing)return;

  const updated={...existing,...p,id:existing.id};
  const n={
    ...c,
    documents:patch(
      c.documents,
      id,
      p
    )
  };

  set(n);
  void persist(n);
  void saveDocument(updated).catch(()=>{
    enqueueOfflineUpsertIfActive("documents",updated.id,updated);
  });
},

deleteDocument:id=>{
  const c=get();

  const n={
    ...c,
    documents:c.documents.filter(
      x=>x.id!==id
    )
  };

  set(n);
  void persist(n);
  void deleteCloudDocument(id).catch(()=>{
    enqueueOfflineSync("documents",id,"delete",{id});
  });
},

addRecurring:r=>{
  const c=get();
  const parsedRun=new Date(r.nextRun);
  const derivedAnchor =
    r.anchorDay !== undefined
      ? r.anchorDay
      : (r.frequency==="monthly" || r.frequency==="yearly") && !Number.isNaN(parsedRun.getTime())
      ? parsedRun.getUTCDate()
      : undefined;
  const enriched: RecurringRule = {
    ...r,
    ...(derivedAnchor !== undefined ? { anchorDay: derivedAnchor } : {}),
  };

  const n={
    ...c,
    recurring:[
      ...c.recurring,
      enriched
    ]
  };

  set(n);
  void persist(n);

  void saveRecurring(enriched)
    .then(cloudRecurring=>{
      if(!cloudRecurring?.cloudId)return;
      if(cloudRecurring.cloudId===enriched.id)return;

      const current=get();

      const recurring=current.recurring.map(item=>
        item.id===enriched.id
          ?{...item,id:String(cloudRecurring.cloudId)}
          :item
      );

      const reconciled={...current,recurring};

      set(reconciled);
      void persist(reconciled);

      logger.info("RECURRING CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud recurring save failed");
      enqueueOfflineUpsertIfActive("recurring",enriched.id,enriched);
    });
},

updateRecurring:(id,p)=>{
  const c=get();

  const existing=c.recurring.find(
    x=>x.id===id
  );

  if(!existing)return;

  const nextFreq = p.frequency ?? existing.frequency;
  let nextAnchor = p.anchorDay !== undefined ? p.anchorDay : existing.anchorDay;
  if (p.nextRun !== undefined && p.anchorDay === undefined) {
    const editedRun = new Date(p.nextRun);
    if (!Number.isNaN(editedRun.getTime()) && (nextFreq === "monthly" || nextFreq === "yearly")) {
      nextAnchor = editedRun.getUTCDate();
    } else if (nextFreq === "weekly") {
      nextAnchor = undefined;
    }
  }

  const patchWithAnchor: Partial<RecurringRule> = {
    ...p,
    ...(nextAnchor !== undefined ? { anchorDay: nextAnchor } : {}),
  };

  const updated={
    ...existing,
    ...patchWithAnchor,
    id:existing.id
  };

  const n={
    ...c,
    recurring:patch(
      c.recurring,
      id,
      patchWithAnchor
    )
  };

  set(n);
  void persist(n);

  void saveRecurring(updated)
    .then(cloudRecurring=>{
      if(!cloudRecurring?.cloudId)return;
      if(cloudRecurring.cloudId===updated.id)return;

      const current=get();

      const recurring=current.recurring.map(item=>
        item.id===updated.id
          ?{...item,id:String(cloudRecurring.cloudId)}
          :item
      );

      const reconciled={...current,recurring};

      set(reconciled);
      void persist(reconciled);

      logger.info("RECURRING CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud recurring update failed");
      enqueueOfflineUpsertIfActive("recurring",updated.id,updated);
    });
},

deleteRecurring:id=>{
  const c=get();

  const n={
    ...c,
    recurring:c.recurring.filter(
      x=>x.id!==id
    )
  };

  set(n);
  void persist(n);

  void deleteCloudRecurring(id).catch(_error=>{
    logger.warn("Cloud recurring delete failed");
    enqueueOfflineSync("recurring",id,"delete",{id});
  });
},
addInvestmentTransaction:t=>{
  const c=get();

  const n={
    ...c,
    investmentTransactions:[
      ...c.investmentTransactions,
      t
    ]
  };

  set(n);
  void persist(n);

  void saveInvestmentTransaction(t)
    .then(cloudTxn=>{
      if(!cloudTxn?.cloudId)return;
      if(cloudTxn.cloudId===t.id)return;

      const current=get();

      const investmentTransactions=
        current.investmentTransactions.map(item=>
          item.id===t.id
            ?{...item,id:String(cloudTxn.cloudId)}
            :item
        );

      const reconciled={
        ...current,
        investmentTransactions
      };

      set(reconciled);
      void persist(reconciled);

      logger.info("INVESTMENT TRANSACTION CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud investment transaction save failed");
      enqueueOfflineUpsertIfActive("investmentTransactions",t.id,t);
    });
},

updateInvestmentTransaction:(id,p)=>{
  const c=get();

  const existing=c.investmentTransactions.find(
    x=>x.id===id
  );

  if(!existing)return;

  const updated={
    ...existing,
    ...p,
    id:existing.id
  };

  const n={
    ...c,
    investmentTransactions:patch(
      c.investmentTransactions,
      id,
      p
    )
  };

  set(n);
  void persist(n);

  void saveInvestmentTransaction(updated)
    .then(cloudTxn=>{
      if(!cloudTxn?.cloudId)return;
      if(cloudTxn.cloudId===updated.id)return;

      const current=get();

      const investmentTransactions=
        current.investmentTransactions.map(item=>
          item.id===updated.id
            ?{...item,id:String(cloudTxn.cloudId)}
            :item
        );

      const reconciled={
        ...current,
        investmentTransactions
      };

      set(reconciled);
      void persist(reconciled);

      logger.info("INVESTMENT TRANSACTION CLOUD ID RECONCILED");
    })
    .catch(_error=>{
      logger.warn("Cloud investment transaction update failed");
      enqueueOfflineUpsertIfActive("investmentTransactions",updated.id,updated);
    });
},

deleteInvestmentTransaction:id=>{
  const c=get();

  const n={
    ...c,
    investmentTransactions:
      c.investmentTransactions.filter(
        x=>x.id!==id
      )
  };

  set(n);
  void persist(n);

  void deleteCloudInvestmentTransaction(id).catch(_error=>{
    logger.warn("Cloud investment transaction delete failed");
    enqueueOfflineSync("investmentTransactions",id,"delete",{id});
  });
},
markAlertRead:id=>{const c=get(),n={...c,alerts:c.alerts.map(a=>a.id===id?{...a,read:true}:a)};set(n);void persist(n);},
refreshGoals:async()=>{
 try{
  if (isDataResetInProgress()) return;
  const startResetGen = getDataResetGeneration();
  const cloud=await pullAll();

  if(!cloud || isDataResetInProgress() || getDataResetGeneration() !== startResetGen)return;

  await get().syncFromCloud(cloud);

 }catch(_error){
  logger.error("GOAL REFRESH FAILED");
 }
},

refreshAlerts:async()=>{
 try{
  if (isDataResetInProgress()) return;
  const startResetGen = getDataResetGeneration();
  const cloud=await pullAll();

  if(cloud && !isDataResetInProgress() && getDataResetGeneration() === startResetGen){
   await get().syncFromCloud(cloud);
  }

  if (isDataResetInProgress() || getDataResetGeneration() !== startResetGen) return;
  const latest=get();
  const prefs=await readAlertPrefs();
  if (isDataResetInProgress() || getDataResetGeneration() !== startResetGen) return;
  const readIds=new Set((latest.alerts||[]).filter(a=>a.read).map(a=>a.id));
  const nextAlerts=buildAlerts(
   latest.transactions,
   latest.budgets,
   latest.accounts,
   latest.goals,
   latest.recurring,
   prefs,
   latest.alerts,
   latest.savingsSweeps || []
  ).map(a=>readIds.has(a.id)?{...a,read:true}:a);
  const nextState={...latest,alerts:nextAlerts};
  set(nextState);
  void persist(nextState);

 }catch(_error){
  logger.error("ALERT REFRESH FAILED");
 }
},
runAutomations:async()=>{
 if(automationsMutex) return automationsMutex;
 const run = (async()=>{
 if (isDataResetInProgress()) return;
 const startResetGen = getDataResetGeneration();
 const c=get();

 const snap=createDailySnapshot(
   c.accounts,
   c.assets,
   c.liabilities,
   c.snapshots,
   new Date(),
   c.holdings,
   c.fixedDeposits
 );

 const rr=executeDueRecurring(
   c.recurring,
   new Date()
 );

 for(const t of rr.transactions){
   await get().addTransaction(t);
 }

 const alertPrefs=await readAlertPrefs();
 if (isDataResetInProgress() || getDataResetGeneration() !== startResetGen) return;
 const latest=get();
 const readIds=new Set((latest.alerts||[]).filter(a=>a.read).map(a=>a.id));
 const nextAlerts=buildAlerts(
   latest.transactions,
   latest.budgets,
   latest.accounts,
   latest.goals,
   rr.rules,
   alertPrefs,
   latest.alerts,
   latest.savingsSweeps || []
 ).map(a=>readIds.has(a.id)?{...a,read:true}:a);

 const previousById=new Map(c.recurring.map(r=>[r.id,r]));
 const rulesChanged=rr.rules.some(updatedRule=>{
   const prev=previousById.get(updatedRule.id);
   return !prev || prev.nextRun!==updatedRule.nextRun || prev.active!==updatedRule.active;
 });
 const existingAlerts=latest.alerts||[];
 const alertsChanged=
   nextAlerts.length!==existingAlerts.length ||
   nextAlerts.some((a,i)=>{
     const b=existingAlerts[i];
     return !b || a.id!==b.id || a.title!==b.title || a.message!==b.message || a.severity!==b.severity || !!a.read!==!!b.read;
   });

 if(!isDataResetInProgress() && getDataResetGeneration() === startResetGen && (snap!==null || rr.transactions.length>0 || rulesChanged || alertsChanged)){
   const n:any={
     ...latest,
     recurring:rr.rules,
     snapshots:snap
       ? [...latest.snapshots,snap]
       : latest.snapshots,
     alerts:nextAlerts,
   };

   set(n);
   await persist(n);
 }

 for(const updatedRule of rr.rules){
   const prev=previousById.get(updatedRule.id);
   if(prev && (prev.nextRun!==updatedRule.nextRun || prev.active!==updatedRule.active)){
     void saveRecurring(updatedRule).catch(()=>{
       enqueueOfflineUpsertIfActive("recurring",updatedRule.id,updatedRule);
     });
   }
 }

 const sweepCheckDate = new Date();
 const stateAfterAutomation = get();
 if (!sweepCacheInputs || sweepCacheInputs.budgets!==stateAfterAutomation.budgets ||
     sweepCacheInputs.transactions!==stateAfterAutomation.transactions ||
     sweepCacheInputs.accounts!==stateAfterAutomation.accounts) {
   skippedZeroSweepCache.clear();
   sweepCacheInputs={budgets:stateAfterAutomation.budgets,transactions:stateAfterAutomation.transactions,accounts:stateAfterAutomation.accounts};
 }
 const enabledFrom = stateAfterAutomation.savingsSweepEnabledFromMonth;
 if (enabledFrom && (stateAfterAutomation.savingsSweepSourceAccountId && stateAfterAutomation.savingsSweepDestinationAccountId)) {
   // Never sweep an in-progress month before the full calendar month has finished.
   const latestDueMonth = new Date(sweepCheckDate.getFullYear(), sweepCheckDate.getMonth(), 0);
   const [enabledYear, enabledMonth] = enabledFrom.split("-").map(Number);
   const monthCursor = new Date(enabledYear, enabledMonth - 1, 1);
   const latestMonthCursor = new Date(latestDueMonth.getFullYear(), latestDueMonth.getMonth(), 1);
   let catchUpCount = 0;
   while (
     monthCursor <= latestMonthCursor &&
     catchUpCount < 36 &&
     !isDataResetInProgress() &&
     getDataResetGeneration() === startResetGen &&
     get().savingsSweepEnabledFromMonth &&
     get().savingsSweepSourceAccountId &&
     get().savingsSweepDestinationAccountId
   ) {
     const monthEnd = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0);
     const monthKey = `${monthCursor.getFullYear()}-${String(monthCursor.getMonth() + 1).padStart(2, "0")}`;
     const skipKey = `${getActiveUserId() || "local"}:${monthKey}`;
     if (!(get().savingsSweeps || []).some(s => s.month === monthKey) && !skippedZeroSweepCache.has(skipKey)) {
       try {
         catchUpCount += 1;
         const sweepRes = await get().sweepBudgetToSavings(monthEnd);
         if (!sweepRes.success) {
           skippedZeroSweepCache.add(skipKey);
         }
       } catch {
         logger.warn("Month-end automated savings transfer failed");
       }
     }
     monthCursor.setMonth(monthCursor.getMonth() + 1);
   }
 }
 })();
 automationsMutex = run.finally(()=>{
  automationsMutex = null;
 });
 return automationsMutex;
},
importTransactions:rows=>{
 const c=get();let count=0,accountsNext=c.accounts;
 const imported:Transaction[]=[];
 const accountIds=new Set(c.accounts.map(account=>account.id));
 const accountCurrencies=new Map(c.accounts.map(account=>[account.id,account.currency]));
 if(rows.some(row=>!isInrCurrency(row.currency) ||
    (row.accountId && !isInrCurrency(accountCurrencies.get(row.accountId))) ||
    (row.destinationAccountId && !isInrCurrency(accountCurrencies.get(row.destinationAccountId))) ||
    (!row.accountId && c.accounts.length===1 && !isInrCurrency(c.accounts[0].currency)))){
  throw new Error("Convert imported amounts to INR before adding them to the ledger.");
 }
 const externalIds=new Set<string>();
 const nearby=new Map<string,number[]>();
 const duplicateKey=(t:Transaction)=>JSON.stringify([t.accountId,t.amount,t.type,(t.merchant||"").toLowerCase()]);
 for(const existing of c.transactions){
  if(existing.externalId){externalIds.add(existing.externalId);continue;}
  const key=duplicateKey(existing), dates=nearby.get(key)||[];
  dates.push(new Date(existing.date).getTime());nearby.set(key,dates);
 }
 const transactionTypes=new Set(["income","expense","transfer","investment_buy","investment_sell","refund","fee","liability_payment"]);
 for(const row of rows){
  const amount=Number(row.amount);
  if(!Number.isFinite(amount)||amount<=0||typeof row.date!=="string"||!Number.isFinite(new Date(row.date).getTime())||!transactionTypes.has(String(row.type))||typeof row.category!=="string"||!row.category.trim())continue;
  const accountId=row.accountId|| (accountsNext.length===1?accountsNext[0].id:undefined);
  if(!accountId||!accountIds.has(accountId))continue;
  if(row.type==="transfer"){
   const destId=typeof row.destinationAccountId==="string"?row.destinationAccountId.trim():"";
   if(!destId||destId===accountId||!accountIds.has(destId))continue;
  }
  const t:Transaction={...row,id:row.id||createId(),accountId,amount,type:row.type as Transaction["type"],category:row.category.trim(),date:row.date,source:"sync"};
  const key=duplicateKey(t), time=new Date(t.date).getTime();
  const duplicate=t.externalId ? externalIds.has(t.externalId)
   : (nearby.get(key)||[]).some(date=>Math.abs(date-time)<120000);
  if(duplicate)continue;
  if(t.externalId)externalIds.add(t.externalId);
  else {const dates=nearby.get(key)||[];dates.push(time);nearby.set(key,dates);}
  accountsNext=applyTransactionToAccounts(accountsNext,t);imported.push(t);count++;
 }
 if(count>0){
  const n:any={...c,accounts:accountsNext,transactions:[...imported].reverse().concat(c.transactions)};
  set(n);
  void persist(n);
  saveChangedAccounts(c.accounts,accountsNext);
  for(const item of imported){
   void saveTransaction(item).catch(()=>{
    enqueueOfflineUpsertIfActive("transactions",item.id,item);
   });
  }
 }
 return count;
},
importBackup:async data=>{
 if(!validateBackup(data))return false;
 await waitForPendingTransactionSyncs();
 // Existing operations belong to the current ledger. Preserve them and require
 // their resolution before replacing that ledger.
 const [queued, dead] = await Promise.all([loadSyncQueue(), loadDeadLetterSyncQueue()]);
 if (queued.length || dead.length || await hasPendingBackupUpload()) return false;
 const c=get();
 const accounts = Array.isArray(data.accounts) ? data.accounts.map(normalizeAccount).filter((a: any) => !a.archived) : [];
 const archivedAccounts = Array.isArray(data.archivedAccounts)
   ? data.archivedAccounts.map(normalizeAccount)
   : (Array.isArray(data.accounts) ? data.accounts.map(normalizeAccount).filter((a: any) => a.archived) : []);
 const n:any={
   ...c,
   accounts,
   archivedAccounts,
   transactions: Array.isArray(data.transactions) ? data.transactions.map(normalizeTransaction) : [],
   assets: Array.isArray(data.assets) ? data.assets.map(normalizeAsset) : [],
   liabilities: Array.isArray(data.liabilities) ? data.liabilities.map(normalizeLiability) : [],
   goals: Array.isArray(data.goals) ? data.goals.map(normalizeGoal) : [],
   budgets: Array.isArray(data.budgets) ? data.budgets.map(normalizeBudget) : [],
   holdings: Array.isArray(data.holdings) ? data.holdings.map(normalizeHolding) : [],
   recurring: Array.isArray(data.recurring) ? data.recurring.map(normalizeRecurring) : [],
   snapshots: Array.isArray(data.snapshots) ? data.snapshots : [],
   investmentTransactions: Array.isArray(data.investmentTransactions) ? data.investmentTransactions.map(normalizeInvestmentTransaction) : [],
   documents: Array.isArray(data.documents) ? data.documents.map(normalizeDocument) : [],
   alerts: Array.isArray(data.alerts) ? data.alerts : [],
   fixedDeposits: Array.isArray(data.fixedDeposits) ? data.fixedDeposits.map(normalizeFixedDeposit) : [],
   savingsSweeps: Array.isArray(data.savingsSweeps) ? data.savingsSweeps.map(normalizeSavingsSweep) : [],
   savingsSweepSourceAccountId: data.savingsSweepSourceAccountId ?? null,
   savingsSweepDestinationAccountId: data.savingsSweepDestinationAccountId ?? null,
   savingsSweepEnabledFromMonth: data.savingsSweepEnabledFromMonth ?? null,
 };
 set(n);
 try {
  await persist(n);
  if (supabase) await setPendingBackupUpload(true);
 } catch (error) {
  set(c);
  await persist(c);
  if (supabase) await setPendingBackupUpload(false);
  throw error;
 }
 pendingBackupSync = (async () => {
  if (!supabase) return true;
  try {
   await queueBackupUpload(get());
   const { processSyncQueue } = await import("./syncEngine");
   const result = await processSyncQueue();
   if (result.offline || result.failed || (await loadSyncQueue()).length) return false;
   await setPendingBackupUpload(false);
   return true;
  } catch {
   logger.warn("Cloud backup upload remains pending");
   return false;
  }
 })().finally(()=>{ pendingBackupSync = null; });
 return true;
},

addIncome:async(id,n,c,m,p)=>{await get().addTransaction({id:createId(),accountId:id,amount:n,type:"income",category:c,merchant:m,paymentMethod:p,date:new Date().toISOString(),source:"manual"});},
addExpense:async(id,n,c,m,p)=>{await get().addTransaction({id:createId(),accountId:id,amount:n,type:"expense",category:c,merchant:m,paymentMethod:p,date:new Date().toISOString(),source:"manual"});},
addTransfer:async(from,to,n,note)=>{
 const state=get();
 const source=state.accounts.find(account=>account.id===from);
 const destination=state.accounts.find(account=>account.id===to);
 if(!Number.isFinite(n)||n<=0)throw new Error("Enter a transfer amount greater than zero.");
 if(!source||!destination)throw new Error("Choose two accounts that still exist.");
 if(from===to)throw new Error("Source and destination accounts must be different.");
 if(source.balance<n)throw new Error(`Insufficient balance in ${source.name}.`);
 const externalId=`manual-transfer:${createId()}`;
 await get().addTransaction({id:createId(),accountId:from,destinationAccountId:to,amount:n,type:"transfer",category:"Transfer",note,date:new Date().toISOString(),source:"manual",externalId});
 if(!get().transactions.some(transaction=>transaction.externalId===externalId))throw new Error("The transfer could not be recorded.");
},
payLiability:(liabilityId,accountId,amount)=>{
 const c=get(),l=c.liabilities.find(x=>x.id===liabilityId);
 const acc=c.accounts.find(x=>x.id===accountId);
 const cleanAmount=round2(amount);
 if(!l||!acc||!Number.isFinite(cleanAmount)||cleanAmount<=0||cleanAmount>l.outstandingAmount)return;
 const nextOutstanding=round2(Math.max(0,l.outstandingAmount-cleanAmount));
 const nextL=patch(c.liabilities,liabilityId,{outstandingAmount:nextOutstanding});
 const t:Transaction={id:createId(),accountId,amount:cleanAmount,type:"liability_payment",category:"Debt Payment",merchant:l.name,note:`Payment toward ${l.name}`,date:new Date().toISOString(),source:"manual"};
 const n={...c,liabilities:nextL,accounts:applyTransactionToAccounts(c.accounts,t),transactions:[t,...c.transactions]};
 set(n);void persist(n);saveChangedAccounts(c.accounts,n.accounts);
 void saveTransaction(t).catch(()=>{enqueueOfflineSync("transactions",t.id,"upsert",t);});
 const updatedLiability=nextL.find(x=>x.id===liabilityId);
 if(updatedLiability){
  void saveLiability(updatedLiability).catch(()=>{enqueueOfflineSync("liabilities",updatedLiability.id,"upsert",updatedLiability);});
 }
},
setThemeMode:async(mode)=>{
 applyTheme(mode);
 set({themeMode:mode});
 try{
  await AsyncStorage.setItem(THEME_STORAGE_KEY,mode);
  if(typeof window!=="undefined"&&typeof localStorage!=="undefined"){
   localStorage.setItem(THEME_STORAGE_KEY,mode);
  }
 }catch{}
 await persist(get());
},

toggleHideBalances: () => {
  const next = !get().hideBalances;
  set({ hideBalances: next });
  try {
    void AsyncStorage.setItem(getPrivateStorageKey("financeos_hide_balances"), next ? "true" : "false");
    void AsyncStorage.setItem("financeos_hide_balances", next ? "true" : "false");
    void AsyncStorage.setItem("finance-os-security", JSON.stringify({privacyMode:next}));
  } catch {}
  void persist(get());
  void saveUserPreferences({ hideBalances: next }).catch(() => {});
},

setHideBalances: (hide: boolean) => {
  set({ hideBalances: hide });
  try {
    void AsyncStorage.setItem(getPrivateStorageKey("financeos_hide_balances"), hide ? "true" : "false");
    void AsyncStorage.setItem("financeos_hide_balances", hide ? "true" : "false");
    void AsyncStorage.setItem("finance-os-security", JSON.stringify({privacyMode:hide}));
  } catch {}
  void persist(get());
  void saveUserPreferences({ hideBalances: hide }).catch(() => {});
},
setAccountBalanceHidden:(accountId,hidden)=>{
  if(!accountId)return;
  const current=get().hiddenAccountBalanceIds||[];
  const next=hidden
    ? [...new Set([...current,accountId])]
    : current.filter(id=>id!==accountId);
  set({hiddenAccountBalanceIds:next});
  void AsyncStorage.setItem(getHiddenAccountBalancesKey(),JSON.stringify(next)).catch(()=>{});
  void persist(get());
},
completeOnboarding:async()=>{
 set({hasCompletedOnboarding:true});
 await persist(get());
},
resetOnboarding:async()=>{
 set({hasCompletedOnboarding:false});
 await persist(get());
},
upgradeSubscription:async()=>{
 throw new Error("Purchases are unavailable until verified billing is configured.");
},
restorePurchases:async()=>false,
triggerFullFinancialSync:async()=>{
 set({isAutoSyncing:true});
 try{
  const {syncNow}=await import("./sync");
  const result=await syncNow();

  if(!result.ok){
   return {
    success:false,
    message:result.message
   };
  }

  const timestamp=new Date().toISOString();
  set({lastAutoSyncTime:timestamp});
  await persist(get());

  return {
   success:true,
   timestamp,
   accountsSynced:get().accounts.length,
   message:result.message
  };
 }catch{
  return {
   success:false,
   message:"Cloud sync failed. Your local records remain available."
  };
 }finally{
  set({isAutoSyncing:false});
 }
},
clearUserData:()=>{
 setActiveUserId(null);
 skippedZeroSweepCache.clear();
 set({
   accounts:[],archivedAccounts:[],transactions:[],assets:[],liabilities:[],goals:[],
  budgets:[],snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
  documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,
  hideBalances:false,hiddenAccountBalanceIds:[],hasCompletedOnboarding:false,isPremium:false,subscriptionTier:"free",subscriptionExpiry:null,lastAutoSyncTime:null,isAutoSyncing:false,hydrated:true
 });
},
resetAllFinancialData:async()=>{
 skippedZeroSweepCache.clear();
 const currentTheme=get().themeMode;
 set({
  accounts:[],archivedAccounts:[],transactions:[],assets:[],liabilities:[],goals:[],
  budgets:[],snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
  documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,
  hiddenAccountBalanceIds:[],hasCompletedOnboarding:true,lastAutoSyncTime:null,isAutoSyncing:false,hydrated:true,themeMode:currentTheme
 });
 await persist(get(), true);
 await flushPendingPersists(getActiveUserId());
},
loadDemoSandboxData:async()=>{
 const currentTheme=get().themeMode;
 const demoState={
   accounts:demoAccounts,archivedAccounts:[],transactions:demoTransactions,assets:demoAssets,liabilities:demoLiabilities,
  goals:[{id:"g1",name:"Emergency Fund",target:200000,current:85000}],
  budgets:[{id:"b1",category:"Food",monthlyLimit:8000,rollover:false},{id:"b2",category:"Shopping",monthlyLimit:10000,rollover:false}],
  fixedDeposits: demoFixedDeposits,
  savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,
  themeMode:currentTheme
 };
 set(demoState);
 await persist(get());
}
}));
