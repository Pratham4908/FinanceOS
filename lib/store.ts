import { logger } from "./logger";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { Account, Asset, Goal, Liability, Transaction, FixedDeposit, MonthlySavingsSweep } from "./types";
import { applyTransactionToAccounts, round2 } from "./finance";
import { calculateSavingsSweepBreakdown } from "./budget";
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
  saveDocument,
  deleteDocument as deleteCloudDocument,
  saveUserPreferences,
  replaceCloudSnapshot,
  pullAll,
  rememberCloudAccountId,
  resolveCloudAccountId,
  setCloudUserScope,
} from "./cloud";
import {
  getPrivateStorageKey,
  setPrivateStorageUserId,
} from "./privateStorage";
import {
  readSecureLedger,
  writeSecureLedger,
} from "./secureLedgerStorage";
import { createId } from "./id";
import { Snapshot } from "./networth";
import { InvestmentTxn } from "./investmentLedger";
import { FinanceDocument } from "./documents";
import { buildAlerts, AlertItem, AlertPreferences } from "./alerts";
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
import { enqueueSync } from "./syncQueue";

export type Budget={id:string;category:string;monthlyLimit:number;rollover:boolean;unusedAction?:"carry_over"|"transfer_to_savings"};
export type RecurringRule={id:string;name:string;accountId:string;amount:number;type:"income"|"expense";category:string;merchant?:string;frequency:"weekly"|"monthly"|"yearly";nextRun:string;active:boolean};

export type Holding={id:string;symbol:string;name:string;quantity:number;averageCost:number;currentPrice:number;assetClass:"equity"|"mutual_fund"|"etf"|"bond"|"gold"|"crypto"|"other";currency:string};
export type FullFinancialSyncResult={success:boolean;timestamp?:string;accountsSynced?:number;message:string};

const demoAccounts:Account[]=[
{id:"a1",name:"Primary Savings",institution:"Your Bank",type:"bank",balance:148500,connected:false},
{id:"a2",name:"Cash",institution:"Personal",type:"cash",balance:12000,connected:false},
{id:"a3",name:"Credit Card",institution:"Your Bank",type:"credit_card",balance:-18000,connected:false}];
const demoAssets:Asset[]=[
{id:"as1",name:"Laptop",type:"electronics",purchaseValue:90000,currentValue:62000},
{id:"as2",name:"Gold",type:"gold",purchaseValue:50000,currentValue:72000}];
const demoLiabilities:Liability[]=[{id:"l1",name:"Education Loan",originalAmount:300000,outstandingAmount:120000}];
const demoTransactions:Transaction[]=[
{id:"t1",accountId:"a1",amount:45000,type:"income",category:"Salary",date:new Date().toISOString(),source:"demo"},
{id:"t2",accountId:"a1",amount:450,type:"expense",category:"Food",merchant:"Restaurant",paymentMethod:"UPI",date:new Date().toISOString(),source:"demo"}
];

const isTestEnv = typeof process !== "undefined" && process.env?.NODE_ENV === "test";

const defaultInitialAccounts: Account[] = isTestEnv ? demoAccounts : [];
const defaultInitialTransactions: Transaction[] = isTestEnv ? demoTransactions : [];
const defaultInitialAssets: Asset[] = isTestEnv ? demoAssets : [];
const defaultInitialLiabilities: Liability[] = isTestEnv ? demoLiabilities : [];
const defaultInitialGoals: Goal[] = isTestEnv ? [{id:"g1",name:"Emergency Fund",target:200000,current:85000}] : [];
const defaultInitialBudgets: Budget[] = isTestEnv ? [
{id:"b1",category:"Food",monthlyLimit:8000,rollover:false},{id:"b2",category:"Shopping",monthlyLimit:10000,rollover:false}] : [];

export type State = {
 accounts:Account[];archivedAccounts:Account[];transactions:Transaction[];assets:Asset[];liabilities:Liability[];goals:Goal[];
 budgets:Budget[];snapshots:Snapshot[];holdings:Holding[];recurring:RecurringRule[];investmentTransactions:InvestmentTxn[];documents:FinanceDocument[];alerts:AlertItem[];hydrated:boolean;
 fixedDeposits:FixedDeposit[];savingsSweeps:MonthlySavingsSweep[];
 savingsSweepSourceAccountId:string|null;savingsSweepDestinationAccountId:string|null;savingsSweepEnabledFromMonth:string|null;
 themeMode:ThemeMode;
 hideBalances:boolean;
 hiddenAccountBalanceIds:string[];
 toggleHideBalances:()=>void;
 setHideBalances:(hide:boolean)=>void;
 setAccountBalanceHidden:(accountId:string,hidden:boolean)=>void;
 hasCompletedOnboarding:boolean;
 completeOnboarding:()=>Promise<void>;
 resetOnboarding:()=>Promise<void>;
 loadDemoSandboxData:()=>Promise<void>;
 setThemeMode:(mode:ThemeMode)=>Promise<void>;
 isPremium:boolean;
 subscriptionTier:"free"|"pro"|"elite";
 subscriptionExpiry:string|null;
 upgradeSubscription:(tier:"pro"|"elite",durationMonths?:number)=>Promise<void>;
 restorePurchases:()=>Promise<boolean>;
 lastAutoSyncTime:string|null;
 isAutoSyncing:boolean;
 triggerFullFinancialSync:()=>Promise<FullFinancialSyncResult>;
 hydrate:(userId?:string)=>Promise<void>;syncFromCloud:(cloud:any)=>Promise<boolean>;
 addTransaction:(t:Transaction)=>Promise<boolean>;
  updateTransaction:(id:string,p:Partial<Transaction>)=>void;
  deleteTransaction:(id:string)=>void;
  refreshTransactions:()=>Promise<void>;
  refreshAccounts:()=>Promise<void>;
 addAccount:(a:Account)=>void;updateAccount:(id:string,p:Partial<Account>)=>void;deleteAccount:(id:string)=>boolean;archiveAccount:(id:string)=>boolean;restoreAccount:(id:string)=>boolean;
 addAsset:(a:Asset)=>void;updateAsset:(id:string,p:Partial<Asset>)=>void;deleteAsset:(id:string)=>void;
 addLiability:(a:Liability)=>void;updateLiability:(id:string,p:Partial<Liability>)=>void;deleteLiability:(id:string)=>void;
 addGoal:(a:Goal)=>void;updateGoal:(id:string,p:Partial<Goal>)=>void;deleteGoal:(id:string)=>void;refreshGoals:()=>Promise<void>;
 addBudget:(b:Budget)=>void;updateBudget:(id:string,p:Partial<Budget>)=>void;deleteBudget:(id:string)=>void;
 addHolding:(h:Holding)=>void;updateHolding:(id:string,p:Partial<Holding>)=>void;deleteHolding:(id:string)=>void;
 addFixedDeposit:(fd:FixedDeposit)=>void;updateFixedDeposit:(id:string,p:Partial<FixedDeposit>)=>void;deleteFixedDeposit:(id:string)=>void;
 setSavingsSweepAccounts:(sourceAccountId:string|null,destinationAccountId:string|null)=>Promise<void>;
 setSavingsSweepEnabled:(enabled:boolean)=>Promise<boolean>;
 sweepBudgetToSavings:(monthDate?:Date,targetAccountId?:string,sourceAccountId?:string)=>Promise<{success:boolean;totalSwept:number;count:number;message:string}>;
 addSnapshot:(s:Snapshot)=>void;
exportJSON:()=>string;exportCSV:()=>string;
addDocument:(d:FinanceDocument)=>void;updateDocument:(id:string,p:Partial<FinanceDocument>)=>void;deleteDocument:(id:string)=>void;addRecurring:(r:RecurringRule)=>void;updateRecurring:(id:string,p:Partial<RecurringRule>)=>void;deleteRecurring:(id:string)=>void;addInvestmentTransaction:(t:InvestmentTxn)=>void;updateInvestmentTransaction:(id:string,p:Partial<InvestmentTxn>)=>void;deleteInvestmentTransaction:(id:string)=>void;markAlertRead:(id:string)=>void;refreshAlerts:()=>Promise<void>;runAutomations:()=>Promise<void>;importTransactions:(rows:Partial<Transaction>[])=>number;importBackup:(data:any)=>boolean;

 addIncome:(id:string,n:number,c:string,m?:string,p?:string)=>Promise<void>;addExpense:(id:string,n:number,c:string,m?:string,p?:string)=>Promise<void>;
 addTransfer:(from:string,to:string,n:number,note?:string)=>Promise<void>;
 payLiability:(liabilityId:string,accountId:string,amount:number)=>void;
 clearUserData:()=>void;
};

export type FinanceState = State;

let activeUserId:string|null=null;
export const setActiveUserId=(uid:string|null)=>{
 activeUserId=uid;
 setPrivateStorageUserId(uid);
 setCloudUserScope(uid);
};
export const getActiveUserId=()=>activeUserId;
const getStorageKey=(uid?:string|null)=>{
 const id=uid!==undefined?uid:activeUserId;
 return id?`finance-os-data:${id}`:"finance-os-data";
};
const getHiddenAccountBalancesKey=()=>`financeos_hidden_account_balances:${activeUserId||"local"}`;

const persist=async(s:State)=>writeSecureLedger(getStorageKey(),{
accounts:s.accounts,archivedAccounts:s.archivedAccounts||[],transactions:s.transactions,assets:s.assets,liabilities:s.liabilities,goals:s.goals,
budgets:s.budgets,snapshots:s.snapshots,holdings:s.holdings,recurring:s.recurring,investmentTransactions:s.investmentTransactions,documents:s.documents,alerts:s.alerts,fixedDeposits:s.fixedDeposits||[],savingsSweeps:s.savingsSweeps||[],savingsSweepSourceAccountId:s.savingsSweepSourceAccountId||null,savingsSweepDestinationAccountId:s.savingsSweepDestinationAccountId||null,savingsSweepEnabledFromMonth:s.savingsSweepEnabledFromMonth||null,
themeMode:s.themeMode,hideBalances:s.hideBalances,isPremium:s.isPremium,subscriptionTier:s.subscriptionTier,subscriptionExpiry:s.subscriptionExpiry,lastAutoSyncTime:s.lastAutoSyncTime,hasCompletedOnboarding:s.hasCompletedOnboarding});
const patch=<T extends {id:string}>(xs:T[],id:string,p:Partial<T>)=>xs.map(x=>x.id===id?{...x,...p}:x);

export async function persistCurrentStoreState(): Promise<void> {
  await persist(useFinanceStore.getState());
}

function enqueueOfflineSync(
  entity: string,
  entityId: string,
  action: "upsert" | "delete",
  payload: any
) {
  void enqueueSync(entity, entityId, action, payload).catch(() => {
    logger.warn("Offline sync enqueue failed");
  });
}

async function readAlertPrefs(): Promise<AlertPreferences | undefined> {
  try {
    const scopedKey = getPrivateStorageKey("financeos_alert_prefs_v1");
    let { data } = await readSecureLedger<Record<string, boolean>>(scopedKey);
    if (!data && activeUserId === null) {
      data = (await readSecureLedger<Record<string, boolean>>("financeos_alert_prefs_v1")).data;
    }
    if (!data || typeof data !== "object") return undefined;
    return {
      budget: data.budgetAlerts !== false,
      largeTx: data.anomalyAlerts !== false,
      recurringDue: data.recurringReminders !== false,
      lowBalance: data.lowBalanceAlerts !== false,
      goalDeadline: data.goalAlerts !== false,
      topCategory: data.topCategoryAlerts !== false,
    };
  } catch {
    return undefined;
  }
}

let automationsMutex: Promise<void> | null = null;
const skippedZeroSweepCache = new Set<string>();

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

const withoutArchivedCloudAccounts=(cloudAccounts:Account[],archivedAccounts:Account[])=>{
 const archivedIds=new Set(archivedAccounts.map(account=>String(account.id)));
 const archivedIdentity=new Set(archivedAccounts.map(account=>[
  String(account.name||"").trim().toLowerCase(),
  String(account.institution||"").trim().toLowerCase(),
  account.type
 ].join("|")));
 return cloudAccounts.filter(account=>!archivedIds.has(String(account.id))&&!archivedIdentity.has([
  String(account.name||"").trim().toLowerCase(),
  String(account.institution||"").trim().toLowerCase(),
  account.type
 ].join("|")));
};

const saveChangedAccounts=(
  before:Account[],
  after:Account[]
)=>{
  const beforeById=new Map(
    before.map(a=>[a.id,a])
  );

  for(const account of after){
    const old=beforeById.get(account.id);

    if(old && old.balance!==account.balance){
      void saveAccount(account).catch(()=>{
        logger.warn("Cloud account balance save failed");
        enqueueOfflineSync("accounts",account.id,"upsert",account);
      });
    }
  }
};

export const useFinanceStore=create<State>((set,get)=>({
accounts:defaultInitialAccounts,archivedAccounts:[],transactions:defaultInitialTransactions,assets:defaultInitialAssets,liabilities:defaultInitialLiabilities,
goals:defaultInitialGoals,budgets:defaultInitialBudgets,
snapshots:[],holdings:[],recurring:[],investmentTransactions:[],documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,hydrated:false,
 themeMode:getInitialTheme(),hideBalances:false,hiddenAccountBalanceIds:[],hasCompletedOnboarding:false,isPremium:false,subscriptionTier:"free",subscriptionExpiry:null,lastAutoSyncTime:null,isAutoSyncing:false,

hydrate:async(userId?:string)=>{
 if(userId!==undefined){setActiveUserId(userId);}
 const storageKey=getStorageKey(activeUserId);
 let d: any = null;
 try {
  const loaded = await readSecureLedger(storageKey);
  d = loaded.data;
 } catch {
  logger.error("Encrypted ledger could not be read; preserving saved records");
  throw new Error("The saved FinanceOS ledger could not be safely opened.");
 }
 const savedThemeKey=await AsyncStorage.getItem(THEME_STORAGE_KEY);

 if(d){

  const isLegacyDemoAccount = (a: any) =>
   !a ||
   a.institution === "Finance OS Demo Bank" ||
   (a.institution === "Your Bank" && (a.id === "a1" || a.id === "a3")) ||
   (a.id === "a2" && a.name === "Cash" && a.institution === "Personal") ||
   (typeof a.id === "string" && (a.id.startsWith("mock_") || a.id.startsWith("pan_bank_hdfc_") || a.id.startsWith("pan_bank_sbi_") || a.id.startsWith("pan_bank_icici_") || a.id.startsWith("pan_cc_hdfc_")));

  const isLegacyDemoTransaction = (t: any) =>
   !t || t.id === "t1" || t.id === "t2" || t.source === "demo" ||
   t.accountId === "a1" || t.accountId === "a2" || t.accountId === "a3" ||
   (typeof t.externalId === "string" && (t.externalId.startsWith("mock_") || t.externalId.startsWith("pan_tx_")));

  const isLegacyDemoAsset = (as: any) =>
   !as || as.id === "as1" || as.id === "as2" ||
   (typeof as.id === "string" && (as.id.startsWith("mock_") || as.id.startsWith("pan_fd_")));

  const isLegacyDemoLiability = (l: any) =>
   !l || l.id === "l1" ||
   (typeof l.id === "string" && (l.id.startsWith("mock_") || l.id.startsWith("pan_loan_")));

  const isLegacyDemoHolding = (h: any) =>
   !h || (typeof h.id === "string" && (h.id.startsWith("pan_eq_") || h.id.startsWith("pan_mf_")));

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
    (activeUserId === null ? await AsyncStorage.getItem("financeos_hide_balances") : null);
  const hideBalances = savedHide !== null ? savedHide === "true" : (d.hideBalances ?? false);
  let hiddenAccountBalanceIds:string[]=[];
  try{
   const rawHidden=await AsyncStorage.getItem(getHiddenAccountBalancesKey());
   const parsedHidden=rawHidden?JSON.parse(rawHidden):[];
   if(Array.isArray(parsedHidden))hiddenAccountBalanceIds=parsedHidden.filter((id:any)=>typeof id==="string");
  }catch{}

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
   fixedDeposits:(d.fixedDeposits||[]).filter((fd:any)=>isTestEnv||(typeof fd?.id==="string"&&!fd.id.startsWith("mock_"))),
   savingsSweeps:d.savingsSweeps||[],
   savingsSweepSourceAccountId:d.savingsSweepSourceAccountId||null,
   savingsSweepDestinationAccountId:d.savingsSweepDestinationAccountId||null,
   savingsSweepEnabledFromMonth:d.savingsSweepEnabledFromMonth||null,
   hasCompletedOnboarding: d.hasCompletedOnboarding !== undefined ? !!d.hasCompletedOnboarding : false,
   hydrated:true
  });

  await writeSecureLedger(
   storageKey,
   {
    ...d,
    accounts,
     archivedAccounts,
    transactions,
    assets,
    liabilities,
    holdings,
    goals,
    budgets,
    fixedDeposits: (d.fixedDeposits || []).filter((fd: any) => isTestEnv || (typeof fd?.id === "string" && !fd.id.startsWith("mock_"))),
    savingsSweeps: d.savingsSweeps || [],
    savingsSweepSourceAccountId: d.savingsSweepSourceAccountId || null,
    savingsSweepDestinationAccountId: d.savingsSweepDestinationAccountId || null,
    savingsSweepEnabledFromMonth: d.savingsSweepEnabledFromMonth || null,
    isPremium: false,
    subscriptionTier: "free",
    subscriptionExpiry: null,
    themeMode
   }
  );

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

 const syncStartUserId = activeUserId;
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

   const localName=
     String(localAccount.name||"")
       .trim()
       .toLowerCase();

   if(!localName)continue;

   const cloudAccount=
     (cloud.accounts||[]).find((account:any)=>
       String(account?.name||"")
         .trim()
         .toLowerCase()===localName
   );

   if(cloudAccount?.id){
     rememberCloudAccountId(
       localId,
       String(cloudAccount.id)
     );
   }
 }

 logger.info("FINANCE SYNCFROMCLOUD BEFORE TRANSACTION RECONCILIATION");

 const allCloudTxNormalized = (cloud.transactions || []).map(normalizeTransaction);
 const deletedCloudTxIds = new Set(
   allCloudTxNormalized.filter((item: any) => item.isDeleted).map((item: any) => String(item.id))
 );
 const localTxsWithoutCloudTombstones: Transaction[] = [];
 let accountsAdjustedForRemoteDeletes = c.accounts;
 let archivedAdjustedForRemoteDeletes = c.archivedAccounts || [];

 for (const localTx of c.transactions) {
   if (deletedCloudTxIds.has(String(localTx.id))) {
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

 const cloudAccountsNormalized=(cloud.accounts||[])
   .map(normalizeAccount)
   .filter((a:any)=>!a.isDeleted);
 const cloudToLocalAccountId = buildCloudToLocalAccountIdMap(
   [...accountsAdjustedForRemoteDeletes, ...archivedAdjustedForRemoteDeletes],
   cloudAccountsNormalized
 );

 const tx=reconcileTransactions(
   localTxsWithoutCloudTombstones,
   cloudTransactions,
   cloudToLocalAccountId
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
   { preserveBalanceIds }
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

 const mergeById=(local:any[],remote:any[])=>{
  const map=new Map<string,any>();

  for(const item of remote||[]){
    if(item?.id){
      map.set(String(item.id),item);
    }
  }

  for(const item of local||[]){
    if(item?.id && !map.has(String(item.id)) && !item.isDeleted){
      map.set(String(item.id),item);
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

 if (activeUserId !== syncStartUserId) {
   return false;
 }

 const n={
  ...c,
  accounts:ac,
  archivedAccounts:nextArchivedAccounts,
  transactions:uniqueTransactions,
  assets:mergeById(c.assets,cloudAssets),
  liabilities:mergeById(
    c.liabilities,
    (cloud.liabilities||[]).map(normalizeLiability)
  ),
  goals:mergeById(
    c.goals,
    (cloud.goals||[]).map(normalizeGoal)
  ),
  budgets:mergeById(c.budgets,cloudBudgets),
  holdings:mergeById(c.holdings,cloudHoldings),
  recurring:mergeById(c.recurring,cloudRecurring),
  investmentTransactions:mergeById(c.investmentTransactions||[],cloudInvestmentTxns),
  fixedDeposits:mergeById(c.fixedDeposits||[],cloudFixedDeposits),
  savingsSweeps:mergeById(c.savingsSweeps||[],cloudSavingsSweeps),
  documents:mergeById(c.documents||[],cloudDocuments),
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

 if(!t?.accountId || !Number.isFinite(t.amount) || t.amount < 0){
  logger.error("ADD TRANSACTION REJECTED: INVALID INPUT OR MISSING ACCOUNT");
  return false;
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
     Math.abs(+new Date(x.date)-+new Date(normalizedTx.date))<120000 &&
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

 try{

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

  }catch(_error){
    logger.error("SAVE TRANSACTION FAILED (ENQUEUING FOR SYNC)");
    try {
      if (get().transactions.some((item) => item.id === normalizedTx.id)) {
        await enqueueSync("transactions", normalizedTx.id, "upsert", normalizedTx);
      }
    } catch {
      // offline-safe fallback
    }
  }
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
  if (old.type === "transfer" && old.category === "Savings Sweep") {
    const sweepMonthSource = `${old.note || ""} ${old.merchant || ""}`;
    const match = sweepMonthSource.match(/(?:\bfor\s+|\()(\d{4}-\d{2})\)?/);
    if (match?.[1]) {
      savingsSweepsNext = savingsSweepsNext.filter((s) => s.month !== match[1]);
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

  void deleteCloudTransaction(id).catch(()=>{
    logger.warn("Cloud transaction delete failed");
    enqueueOfflineSync("transactions",id,"delete",{id});
  });
},

refreshTransactions:async()=>{
  try{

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

    await get().syncFromCloud(cloud);

  }catch(_error){
    logger.error("TRANSACTION REFRESH FAILED");
  }
},

refreshAccounts:async()=>{
  try{
    const cloud=await pullAll();

    if(!cloud)return;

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

      const accounts=current.accounts.map(item=>
        item.id===a.id
          ?{
              ...item,
              id:String(cloudAccount.cloudId)
            }
          :item
      );

      const reconciled={
        ...current,
        accounts
      };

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

      const accounts=current.accounts.map(item=>
        item.id===updated.id
          ?{
              ...item,
              id:String(cloudAccount.cloudId)
            }
          :item
      );

      const reconciled={
        ...current,
        accounts
      };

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

  void resolveCloudAccountId(id)
    .then(cloudId=>{
      return deleteCloudAccount(cloudId);
    })
    .catch(_error=>{
      logger.warn("Cloud account delete failed");
      enqueueOfflineSync("accounts",id,"delete",{id});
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

  const alreadySwept=(c.savingsSweeps||[]).some(s=>s.month===monthKey);
  if(alreadySwept){
    return {
      success:false,
      totalSwept:0,
      count:0,
      message:`Month-end budget has already been swept to Savings for ${monthKey}.`
    };
  }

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
  const allowedAccountTypes=new Set(["bank","cash","wallet"]);
  if(!source||!destination||!allowedAccountTypes.has(source.type)||!allowedAccountTypes.has(destination.type)){
    return {success:false,totalSwept:0,count:0,message:"The selected accounts are unavailable or cannot receive an internal transfer."};
  }
  const breakdown=calculateSavingsSweepBreakdown(c.budgets||[],c.transactions,d,Math.max(0,source.balance));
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
    date:new Date().toISOString(),
    source:"manual"
  };

  const sweepRecord:MonthlySavingsSweep={
    id:createId(),
    month:monthKey,
    sweptAt:new Date().toISOString(),
    totalSwept,
    breakdown,
    destinationAccountId:destination.id
  };

  const nextAccounts=applyTransactionToAccounts(c.accounts,sweepTx);
  const nextTransactions=[sweepTx,...c.transactions];
  const nextSweeps=[sweepRecord,...(c.savingsSweeps||[])];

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

  const n={
    ...c,
    recurring:[
      ...c.recurring,
      r
    ]
  };

  set(n);
  void persist(n);

  void saveRecurring(r)
    .then(cloudRecurring=>{
      if(!cloudRecurring?.cloudId)return;
      if(cloudRecurring.cloudId===r.id)return;

      const current=get();

      const recurring=current.recurring.map(item=>
        item.id===r.id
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
      enqueueOfflineUpsertIfActive("recurring",r.id,r);
    });
},

updateRecurring:(id,p)=>{
  const c=get();

  const existing=c.recurring.find(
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
    recurring:patch(
      c.recurring,
      id,
      p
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
  const cloud=await pullAll();

  if(!cloud)return;

  await get().syncFromCloud(cloud);

 }catch(_error){
  logger.error("GOAL REFRESH FAILED");
 }
},

refreshAlerts:async()=>{
 try{
  const cloud=await pullAll();

  if(cloud){
   await get().syncFromCloud(cloud);
  }

  const latest=get();
  const prefs=await readAlertPrefs();
  const readIds=new Set((latest.alerts||[]).filter(a=>a.read).map(a=>a.id));
  const nextAlerts=buildAlerts(
   latest.transactions,
   latest.budgets,
   latest.accounts,
   latest.goals,
   latest.recurring,
   prefs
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
 const latest=get();
 const readIds=new Set((latest.alerts||[]).filter(a=>a.read).map(a=>a.id));

 const n:any={
   ...latest,
   recurring:rr.rules,
   snapshots:snap
     ? [...latest.snapshots,snap]
     : latest.snapshots,
   alerts:buildAlerts(
     latest.transactions,
     latest.budgets,
     latest.accounts,
     latest.goals,
     rr.rules,
     alertPrefs
   ).map(a=>readIds.has(a.id)?{...a,read:true}:a),
 };

 set(n);
 await persist(n);

 const previousById=new Map(c.recurring.map(r=>[r.id,r]));
 for(const updatedRule of rr.rules){
   const prev=previousById.get(updatedRule.id);
   if(prev && (prev.nextRun!==updatedRule.nextRun || prev.active!==updatedRule.active)){
     void saveRecurring(updatedRule).catch(()=>{
       enqueueOfflineUpsertIfActive("recurring",updatedRule.id,updatedRule);
     });
   }
 }

 const sweepCheckDate = new Date();
 const daysInCurrentMonth = new Date(sweepCheckDate.getFullYear(), sweepCheckDate.getMonth() + 1, 0).getDate();
 const monthEndAutomationDue = sweepCheckDate.getDate() === daysInCurrentMonth;
 const stateAfterAutomation = get();
 const enabledFrom = stateAfterAutomation.savingsSweepEnabledFromMonth;
 if (enabledFrom && (stateAfterAutomation.savingsSweepSourceAccountId && stateAfterAutomation.savingsSweepDestinationAccountId)) {
   const latestDueMonth = monthEndAutomationDue
     ? new Date(sweepCheckDate.getFullYear(), sweepCheckDate.getMonth() + 1, 0)
     : new Date(sweepCheckDate.getFullYear(), sweepCheckDate.getMonth(), 0);
   const [enabledYear, enabledMonth] = enabledFrom.split("-").map(Number);
   const monthCursor = new Date(enabledYear, enabledMonth - 1, 1);
   const latestMonthCursor = new Date(latestDueMonth.getFullYear(), latestDueMonth.getMonth(), 1);
   let catchUpCount = 0;
   while (
     monthCursor <= latestMonthCursor &&
     catchUpCount < 36 &&
     get().savingsSweepEnabledFromMonth &&
     get().savingsSweepSourceAccountId &&
     get().savingsSweepDestinationAccountId
   ) {
     const monthEnd = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0);
     const monthKey = `${monthCursor.getFullYear()}-${String(monthCursor.getMonth() + 1).padStart(2, "0")}`;
     const skipKey = `${activeUserId || "local"}:${monthKey}:${stateAfterAutomation.budgets.length}:${stateAfterAutomation.transactions.length}`;
     if (!(get().savingsSweeps || []).some(s => s.month === monthKey) && !skippedZeroSweepCache.has(skipKey)) {
       try {
         const sweepRes = await get().sweepBudgetToSavings(monthEnd);
         if (!sweepRes.success) {
           skippedZeroSweepCache.add(skipKey);
         }
       } catch {
         logger.warn("Month-end automated savings transfer failed");
       }
     }
     monthCursor.setMonth(monthCursor.getMonth() + 1);
     catchUpCount += 1;
   }
 }
 })();
 automationsMutex = run.finally(()=>{
  automationsMutex = null;
 });
 return automationsMutex;
},
importTransactions:rows=>{
 const c=get();let count=0,accountsNext=c.accounts,txNext=c.transactions;
 const imported:Transaction[]=[];
 const transactionTypes=new Set(["income","expense","transfer","investment_buy","investment_sell","refund","fee","liability_payment"]);
 for(const row of rows){
  const amount=Number(row.amount);
  if(!Number.isFinite(amount)||amount<=0||typeof row.date!=="string"||!Number.isFinite(new Date(row.date).getTime())||!transactionTypes.has(String(row.type))||typeof row.category!=="string"||!row.category.trim())continue;
  const accountId=row.accountId|| (accountsNext.length===1?accountsNext[0].id:undefined);
  if(!accountId||!accountsNext.some(account=>account.id===accountId))continue;
  const t:Transaction={...row,id:row.id||createId(),accountId,amount,type:row.type as Transaction["type"],category:row.category.trim(),date:row.date,source:"sync"};
  const duplicate=t.externalId
   ? txNext.some(x=>x.externalId===t.externalId)
   : txNext.some(x=>!x.externalId&&x.accountId===t.accountId&&x.amount===amount&&x.type===t.type&&Math.abs(+new Date(x.date)-+new Date(t.date))<120000&&(x.merchant||"").toLowerCase()===(t.merchant||"").toLowerCase());
  if(duplicate)continue;
  accountsNext=applyTransactionToAccounts(accountsNext,t);txNext=[t,...txNext];imported.push(t);count++;
 }
 if(count>0){
  const n:any={...c,accounts:accountsNext,transactions:txNext};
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
importBackup:data=>{
 if(!validateBackup(data))return false;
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
 set(n);void persist(n);
 void replaceCloudSnapshot(n).catch(()=>{
  logger.warn("Cloud backup sync queued for retry");
 });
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
loadDemoSandboxData:async()=>{
 const currentTheme=get().themeMode;
 const demoState={
   accounts:demoAccounts,archivedAccounts:[],transactions:demoTransactions,assets:demoAssets,liabilities:demoLiabilities,
  goals:[{id:"g1",name:"Emergency Fund",target:200000,current:85000}],
  budgets:[{id:"b1",category:"Food",monthlyLimit:8000,rollover:false},{id:"b2",category:"Shopping",monthlyLimit:10000,rollover:false}],
  fixedDeposits:[
    {
      id:"fd_demo_1",
      bankName:"HDFC Bank",
      accountNumber:"FD-902188412",
      depositAmount:100000,
      interestRate:7.25,
      compoundingFrequency:"quarterly" as const,
      startDate:"2026-01-15",
      tenureMonths:12,
      maturityDate:"2027-01-15",
      maturityAmount:107450,
      autoRenewal:true,
      payoutOption:"cumulative" as const,
      taxSaver80C:false,
      notes:"Emergency reserve term deposit"
    }
  ],
  savingsSweeps:[],savingsSweepSourceAccountId:null,savingsSweepDestinationAccountId:null,savingsSweepEnabledFromMonth:null,
  themeMode:currentTheme
 };
 set(demoState);
 await persist(get());
}
}));
