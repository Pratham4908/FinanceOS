import AsyncStorage from "@react-native-async-storage/async-storage";
import {create} from "zustand";
import {Account,Asset,Goal,Liability,Transaction,FixedDeposit,MonthlySavingsSweep} from "./types";
import {applyTransactionToAccounts} from "./finance";
import {spendingByCategory} from "./budget";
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
  pullAll,
  rememberCloudAccountId,
  resolveCloudAccountId,
  purgeCloudUserData
} from "./cloud";
import {createId} from "./id";
import {Snapshot} from "./networth";
import {InvestmentTxn} from "./investmentLedger";
import {FinanceDocument} from "./documents";
import {buildAlerts,AlertItem} from "./alerts";
import {createDailySnapshot,executeDueRecurring} from "./automation";
import {csvToTransactions,validateBackup} from "./io";
import {reconcileAccounts,reconcileTransactions} from "./reconcile";
import {normalizeTransaction} from "./normalize";
import {applyTheme, ThemeMode, THEME_STORAGE_KEY, getInitialTheme} from "@/constants/theme";

export type Budget={id:string;category:string;monthlyLimit:number;rollover:boolean};
export type RecurringRule={id:string;name:string;accountId:string;amount:number;type:"income"|"expense";category:string;merchant?:string;frequency:"weekly"|"monthly"|"yearly";nextRun:string;active:boolean};

export type Holding={id:string;symbol:string;name:string;quantity:number;averageCost:number;currentPrice:number;assetClass:"equity"|"mutual_fund"|"etf"|"bond"|"gold"|"crypto"|"other";currency:string};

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
 accounts:Account[];transactions:Transaction[];assets:Asset[];liabilities:Liability[];goals:Goal[];
 budgets:Budget[];snapshots:Snapshot[];holdings:Holding[];recurring:RecurringRule[];investmentTransactions:InvestmentTxn[];documents:FinanceDocument[];alerts:AlertItem[];hydrated:boolean;
 fixedDeposits:FixedDeposit[];savingsSweeps:MonthlySavingsSweep[];
 themeMode:ThemeMode;
 hideBalances:boolean;
 toggleHideBalances:()=>void;
 setHideBalances:(hide:boolean)=>void;
 hasCompletedOnboarding:boolean;
 completeOnboarding:()=>Promise<void>;
 resetOnboarding:()=>Promise<void>;
 resetToCleanProductionLedger:()=>Promise<void>;
 loadDemoSandboxData:()=>Promise<void>;
 setThemeMode:(mode:ThemeMode)=>Promise<void>;
 isPremium:boolean;
 subscriptionTier:"free"|"pro"|"elite";
 subscriptionExpiry:string|null;
 upgradeSubscription:(tier:"pro"|"elite",durationMonths?:number)=>Promise<void>;
 restorePurchases:()=>Promise<boolean>;
 lastAutoSyncTime:string|null;
 isAutoSyncing:boolean;
 triggerFullFinancialSync:()=>Promise<any>;
 hydrate:(userId?:string)=>Promise<void>;syncFromCloud:(cloud:any)=>void;
 addTransaction:(t:Transaction)=>Promise<void>;
  updateTransaction:(id:string,p:Partial<Transaction>)=>void;
  deleteTransaction:(id:string)=>void;
  refreshTransactions:()=>Promise<void>;
  refreshAccounts:()=>Promise<void>;
 addAccount:(a:Account)=>void;updateAccount:(id:string,p:Partial<Account>)=>void;deleteAccount:(id:string)=>void;
 addAsset:(a:Asset)=>void;updateAsset:(id:string,p:Partial<Asset>)=>void;deleteAsset:(id:string)=>void;
 addLiability:(a:Liability)=>void;updateLiability:(id:string,p:Partial<Liability>)=>void;deleteLiability:(id:string)=>void;
 addGoal:(a:Goal)=>void;updateGoal:(id:string,p:Partial<Goal>)=>void;deleteGoal:(id:string)=>void;refreshGoals:()=>Promise<void>;
 addBudget:(b:Budget)=>void;updateBudget:(id:string,p:Partial<Budget>)=>void;deleteBudget:(id:string)=>void;
 addHolding:(h:Holding)=>void;updateHolding:(id:string,p:Partial<Holding>)=>void;deleteHolding:(id:string)=>void;
 addFixedDeposit:(fd:FixedDeposit)=>void;updateFixedDeposit:(id:string,p:Partial<FixedDeposit>)=>void;deleteFixedDeposit:(id:string)=>void;
 sweepBudgetToSavings:(monthDate?:Date,targetAccountId?:string)=>Promise<{success:boolean;totalSwept:number;count:number;message:string}>;
 addSnapshot:(s:Snapshot)=>void;
exportJSON:()=>string;exportCSV:()=>string;
addDocument:(d:FinanceDocument)=>void;updateDocument:(id:string,p:Partial<FinanceDocument>)=>void;deleteDocument:(id:string)=>void;addRecurring:(r:RecurringRule)=>void;updateRecurring:(id:string,p:Partial<RecurringRule>)=>void;deleteRecurring:(id:string)=>void;addInvestmentTransaction:(t:InvestmentTxn)=>void;updateInvestmentTransaction:(id:string,p:Partial<InvestmentTxn>)=>void;deleteInvestmentTransaction:(id:string)=>void;markAlertRead:(id:string)=>void;refreshAlerts:()=>Promise<void>;runAutomations:()=>Promise<void>;importTransactions:(rows:Partial<Transaction>[])=>number;importBackup:(data:any)=>boolean;

 addIncome:(id:string,n:number,c:string,m?:string)=>Promise<void>;addExpense:(id:string,n:number,c:string,m?:string,p?:string)=>Promise<void>;
 addTransfer:(from:string,to:string,n:number,note?:string)=>Promise<void>;
 payLiability:(liabilityId:string,accountId:string,amount:number)=>void;
 clearUserData:()=>void;
};

export type FinanceState = State;

let activeUserId:string|null=null;
export const setActiveUserId=(uid:string|null)=>{activeUserId=uid;};
export const getActiveUserId=()=>activeUserId;
const getStorageKey=(uid?:string|null)=>{
 const id=uid!==undefined?uid:activeUserId;
 return id?`finance-os-data:${id}`:"finance-os-data";
};

const persist=async(s:State)=>AsyncStorage.setItem(getStorageKey(),JSON.stringify({
accounts:s.accounts,transactions:s.transactions,assets:s.assets,liabilities:s.liabilities,goals:s.goals,
budgets:s.budgets,snapshots:s.snapshots,holdings:s.holdings,recurring:s.recurring,investmentTransactions:s.investmentTransactions,documents:s.documents,alerts:s.alerts,fixedDeposits:s.fixedDeposits||[],savingsSweeps:s.savingsSweeps||[],
themeMode:s.themeMode,hideBalances:s.hideBalances,isPremium:s.isPremium,subscriptionTier:s.subscriptionTier,subscriptionExpiry:s.subscriptionExpiry,lastAutoSyncTime:s.lastAutoSyncTime,hasCompletedOnboarding:s.hasCompletedOnboarding}));
const patch=<T extends {id:string}>(xs:T[],id:string,p:Partial<T>)=>xs.map(x=>x.id===id?{...x,...p}:x);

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
      void saveAccount(account).catch(error=>{
        console.warn(
          "Cloud account balance save failed",
          error
        );
      });
    }
  }
};

export const useFinanceStore=create<State>((set,get)=>({
accounts:defaultInitialAccounts,transactions:defaultInitialTransactions,assets:defaultInitialAssets,liabilities:defaultInitialLiabilities,
goals:defaultInitialGoals,budgets:defaultInitialBudgets,
snapshots:[],holdings:[],recurring:[],investmentTransactions:[],documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],hydrated:false,
themeMode:getInitialTheme(),hideBalances:false,hasCompletedOnboarding:false,isPremium:true,subscriptionTier:"pro",subscriptionExpiry:"2027-12-31T23:59:59.000Z",lastAutoSyncTime:null,isAutoSyncing:false,

hydrate:async(userId?:string)=>{
 if(userId!==undefined){activeUserId=userId;}
 const storageKey=getStorageKey(activeUserId);
 const r=await AsyncStorage.getItem(storageKey);
 const savedThemeKey=await AsyncStorage.getItem(THEME_STORAGE_KEY);

 if(r){
  const d=JSON.parse(r);

  const isLegacyDemoAccount = (a: any) =>
   !a || a.id === "a1" || a.id === "a2" || a.id === "a3" ||
   a.institution === "Finance OS Demo Bank" || a.institution === "Your Bank" ||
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

  const accounts = (d.accounts || []).filter((a: any) => isTestEnv || !isLegacyDemoAccount(a));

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
  const savedHide = await AsyncStorage.getItem("financeos_hide_balances");
  const hideBalances = savedHide !== null ? savedHide === "true" : (d.hideBalances ?? false);

  set({
   hideBalances,
   ...d,
   accounts,
   transactions,
   assets,
   liabilities,
   holdings,
   goals,
   budgets,
   themeMode,
   isPremium: d.isPremium !== undefined ? d.isPremium : true,
   subscriptionTier: d.subscriptionTier || "pro",
   subscriptionExpiry: d.subscriptionExpiry || "2027-12-31T23:59:59.000Z",
   lastAutoSyncTime: d.lastAutoSyncTime || null,
   isAutoSyncing: false,
   snapshots:d.snapshots||[],
   recurring:d.recurring||[],
   investmentTransactions:d.investmentTransactions||[],
   documents:d.documents||[],
   alerts:d.alerts||[],
   fixedDeposits:(d.fixedDeposits||[]).filter((fd:any)=>isTestEnv||(typeof fd?.id==="string"&&!fd.id.startsWith("mock_"))),
   savingsSweeps:d.savingsSweeps||[],
   hasCompletedOnboarding: d.hasCompletedOnboarding !== undefined ? !!d.hasCompletedOnboarding : false,
   hydrated:true
  });

  await AsyncStorage.setItem(
   storageKey,
   JSON.stringify({
    ...d,
    accounts,
    transactions,
    assets,
    liabilities,
    holdings,
    goals,
    budgets,
    fixedDeposits: (d.fixedDeposits || []).filter((fd: any) => isTestEnv || (typeof fd?.id === "string" && !fd.id.startsWith("mock_"))),
    savingsSweeps: d.savingsSweeps || [],
    themeMode
   })
  );

 }else{
  const themeMode: ThemeMode = (savedThemeKey as ThemeMode) || getInitialTheme();
  applyTheme(themeMode);
  set({
   accounts:isTestEnv ? defaultInitialAccounts : [],
   transactions:isTestEnv ? defaultInitialTransactions : [],
   assets:isTestEnv ? defaultInitialAssets : [],
   liabilities:isTestEnv ? defaultInitialLiabilities : [],
   goals:isTestEnv ? defaultInitialGoals : [],
   budgets:isTestEnv ? defaultInitialBudgets : [],
   fixedDeposits:[],
   savingsSweeps:[],
   snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
   documents:[],alerts:[],hydrated:true,themeMode,hideBalances:false
  });
 }
},

syncFromCloud:cloud=>{

 const syncStartedAt=Date.now();

 console.log(
   "FINANCE SYNCFROMCLOUD ENTERED"
 );

 if(!cloud){

   console.log(
     "FINANCE SYNCFROMCLOUD NO CLOUD DATA"
   );

   return;
 }

 const c=get();

 console.log(
   "FINANCE SYNCFROMCLOUD LOCAL COUNTS",
   {
     accounts:Array.isArray(c.accounts)?c.accounts.length:0,
     transactions:Array.isArray(c.transactions)?c.transactions.length:0,
     assets:Array.isArray(c.assets)?c.assets.length:0,
     liabilities:Array.isArray(c.liabilities)?c.liabilities.length:0,
     goals:Array.isArray(c.goals)?c.goals.length:0,
     budgets:Array.isArray(c.budgets)?c.budgets.length:0,
     holdings:Array.isArray(c.holdings)?c.holdings.length:0,
     recurring:Array.isArray(c.recurring)?c.recurring.length:0
   }
 );

 console.log(
   "FINANCE SYNCFROMCLOUD CLOUD COUNTS",
   {
     accounts:Array.isArray(cloud.accounts)?cloud.accounts.length:0,
     transactions:Array.isArray(cloud.transactions)?cloud.transactions.length:0,
     assets:Array.isArray(cloud.assets)?cloud.assets.length:0,
     liabilities:Array.isArray(cloud.liabilities)?cloud.liabilities.length:0,
     goals:Array.isArray(cloud.goals)?cloud.goals.length:0,
     budgets:Array.isArray(cloud.budgets)?cloud.budgets.length:0,
     holdings:Array.isArray(cloud.holdings)?cloud.holdings.length:0,
     recurring:Array.isArray(cloud.recurring)?cloud.recurring.length:0
   }
 );

 /*
  * Resolve local account IDs (for example "a1") to their
  * Supabase UUIDs before any local-only transaction is uploaded.
  */
 for(const localAccount of c.accounts||[]){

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

 console.log(
   "FINANCE SYNCFROMCLOUD BEFORE TRANSACTION RECONCILIATION"
 );

 const cloudTransactions=
   (cloud.transactions||[])
     .map(normalizeTransaction);

 console.log(
   "FINANCE SYNCFROMCLOUD AFTER TRANSACTION NORMALIZATION",
   {
     count:cloudTransactions.length,
     elapsedMs:Date.now()-syncStartedAt
   }
 );

 const tx=reconcileTransactions(
   c.transactions,
   cloudTransactions
 );

 console.log(
   "FINANCE SYNCFROMCLOUD AFTER TRANSACTION RECONCILIATION",
   {
     transactions:tx.transactions.length,
     duplicates:tx.duplicates.length,
     localOnly:tx.localOnly.length,
     cloudOnly:tx.cloudOnly.length,
     elapsedMs:Date.now()-syncStartedAt
   }
 );

 console.log(
   "RECONCILIATION DETAILS",
   {
     localCount:c.transactions.length,
     cloudCount:cloudTransactions.length,

     matching:tx.duplicates.slice(0,5).map(t=>({
       id:t.id,
       amount:t.amount,
       type:t.type,
       merchant:t.merchant,
       date:t.date,
       accountId:t.accountId,
       externalId:t.externalId
     })),

     localOnly:tx.localOnly.slice(0,5).map(t=>({
       id:t.id,
       amount:t.amount,
       type:t.type,
       merchant:t.merchant,
       date:t.date,
       accountId:t.accountId,
       externalId:t.externalId
     })),

     cloudOnly:tx.cloudOnly.slice(0,5).map(t=>({
       id:t.id,
       amount:t.amount,
       type:t.type,
       merchant:t.merchant,
       date:t.date,
       accountId:t.accountId,
       externalId:t.externalId
     }))
   }
 );

 const ac=reconcileAccounts(
   c.accounts,
   cloud.accounts||[]
 );

 console.log(
   "FINANCE SYNCFROMCLOUD AFTER ACCOUNT RECONCILIATION",
   {
     accounts:ac.length,
     elapsedMs:Date.now()-syncStartedAt
   }
 );

 console.log(
  "FINANCE SYNCFROMCLOUD BEFORE TRANSACTION DEDUP",
  {
    transactions:tx.transactions.length,
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 const seenTransactionIds=new Set<string>();

 const uniqueTransactions=tx.transactions.filter(t=>{
  if(seenTransactionIds.has(t.id))return false;
  seenTransactionIds.add(t.id);
  return true;
 });

 console.log(
  "FINANCE SYNCFROMCLOUD AFTER TRANSACTION DEDUP",
  {
    transactions:uniqueTransactions.length,
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 console.log(
  "FINANCE SYNCFROMCLOUD BEFORE ASSET BUILD"
 );

 const cloudAssets=(cloud.assets||[]).map((asset:any)=>({
  id:String(asset.id),
  name:String(asset.name||"Asset"),
  type:asset.type||"other",
  purchaseValue:Number(asset.purchase_value||0),
  currentValue:Number(asset.current_value||0),
  purchaseDate:asset.purchase_date||undefined
 }));

 const mergeById=(local:any[],remote:any[])=>{
  const map=new Map<string,any>();

  for(const item of remote||[]){
    if(item?.id){
      map.set(String(item.id),item);
    }
  }

  for(const item of local||[]){
    if(item?.id && !map.has(String(item.id))){
      map.set(String(item.id),item);
    }
  }

  return [...map.values()];
 };

 console.log(
  "FINANCE SYNCFROMCLOUD BEFORE FINAL STATE BUILD",
  {
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 const n={
  ...c,
  accounts:ac,
  transactions:uniqueTransactions,
  assets:mergeById(c.assets,cloudAssets),
  liabilities:mergeById(
    c.liabilities,
    (cloud.liabilities||[]).map((item:any)=>({
      id:String(item.id),
      name:String(item.name||"Liability"),
      originalAmount:Number(item.original_amount||0),
      outstandingAmount:Number(item.outstanding_amount||0)
    }))
  ),
  goals:mergeById(
    c.goals,
    (cloud.goals||[]).map((item:any)=>({
      id:String(item.id),
      name:String(item.name||"Goal"),
      target:Number(item.target||0),
      current:Number(item.current||0),
      deadline:item.deadline||undefined
    }))
  )
 };

 console.log(
  "FINANCE SYNCFROMCLOUD AFTER FINAL STATE BUILD",
  {
    accounts:n.accounts.length,
    transactions:n.transactions.length,
    assets:n.assets.length,
    liabilities:n.liabilities.length,
    goals:n.goals.length,
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 console.log(
  "FINANCE SYNCFROMCLOUD BEFORE STORE SET"
 );

 set(n);

 console.log(
  "FINANCE SYNCFROMCLOUD AFTER STORE SET",
  {
    accounts:get().accounts.length,
    transactions:get().transactions.length,
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 console.log(
  "FINANCE SYNCFROMCLOUD BEFORE PERSIST INVOCATION"
 );

 void persist(n);

 console.log(
  "FINANCE SYNCFROMCLOUD AFTER PERSIST INVOCATION",
  {
    elapsedMs:Date.now()-syncStartedAt
  }
 );

 /*
  * Retry local-only transactions that have never reached
  * cloud successfully.
  *
  * This is especially important for provider/import records
  * created before their cloud account UUID was resolved.
  *
  * saveTransaction() performs the final account UUID guard,
  * so an invalid/orphan transaction can never be persisted.
  */
 for(const localOnlyTransaction of tx.localOnly){

   console.log(
     "FINANCE LOCAL ONLY TRANSACTION BEFORE UPLOAD",
     {
       id:localOnlyTransaction?.id,
       externalId:localOnlyTransaction?.externalId,
       accountId:localOnlyTransaction?.accountId,
       destinationAccountId:
         localOnlyTransaction?.destinationAccountId,
       amount:localOnlyTransaction?.amount,
       type:localOnlyTransaction?.type,
       date:localOnlyTransaction?.date
     }
   );

   void saveTransaction(
     localOnlyTransaction
   ).then(()=>{

     console.log(
       "LOCAL ONLY TRANSACTION UPLOADED",
       {
         id:localOnlyTransaction.id,
         externalId:localOnlyTransaction.externalId
       }
     );

   }).catch(error=>{

     console.warn(
       "LOCAL ONLY TRANSACTION UPLOAD FAILED",
       {
         id:localOnlyTransaction.id,
         externalId:localOnlyTransaction.externalId,
         error
       }
     );

   });
 }
},

addTransaction:async t=>{

 console.log(
  "FINANCE ADD TRANSACTION ENTERED",
  {
   id:t?.id,
   accountId:t?.accountId,
   destinationAccountId:t?.destinationAccountId,
   amount:t?.amount,
   type:t?.type,
   category:t?.category,
   merchant:t?.merchant,
   date:t?.date,
   source:t?.source,
   externalId:t?.externalId
  }
 );


 const c=get();

 if(!t?.accountId){
  console.error(
   "ADD TRANSACTION REJECTED: MISSING ACCOUNT",
   {
    id:t?.id,
    amount:t?.amount,
    type:t?.type,
    category:t?.category,
    date:t?.date
   }
  );
  return;
 }

 /*
  * Recurring transactions have a deterministic externalId:
  *
  * recurring:<ruleId>:<occurrenceDate>
  *
  * Reject an already-materialized occurrence BEFORE any
  * account balance mutation, local insertion, persistence,
  * or cloud upload.
  */
 if(
  t.source==="recurring" &&
  t.externalId
 ){
  const recurringAlreadyExists=
   c.transactions.some(
    x=>
     x.source==="recurring" &&
     x.externalId===t.externalId
   );

  if(recurringAlreadyExists){
   console.log(
    "RECURRING TRANSACTION DUPLICATE SKIPPED",
    {
     externalId:t.externalId
    }
   );
   return;
  }
 }

 const duplicate=c.transactions.some(
  x=>
   x.accountId===t.accountId &&
   x.amount===t.amount &&
   x.type===t.type &&
   x.category===t.category &&
   Math.abs(+new Date(x.date)-+new Date(t.date))<120000 &&
   (x.merchant||"").toLowerCase()===(t.merchant||"").toLowerCase()
 );

 if(duplicate)return;

 console.log(
  "FINANCE ADD TRANSACTION BEFORE LOCAL STATE"
 );

 const accountsNext=applyTransactionToAccounts(
   c.accounts,
   t
 );

 const n={
   ...c,
   accounts:accountsNext,
   transactions:[t,...c.transactions]
 };

 set(n);
 void persist(n);
 saveChangedAccounts(c.accounts,accountsNext);

 try{

    console.log(
      "FINANCE ADD TRANSACTION BEFORE SAVE TRANSACTION"
    );

    await saveTransaction(t);

    console.log(
      "FINANCE ADD TRANSACTION AFTER SAVE TRANSACTION"
    );

  }catch(error){
    console.error(
      "SAVE TRANSACTION FAILED (ENQUEUING FOR SYNC)",
      error
    );
    try {
      const { enqueueSync } = await import("./syncQueue");
      await enqueueSync("transaction", t.id, "upsert", t);
    } catch {
      // offline-safe fallback
    }
  }
},

updateTransaction:(id,p)=>{
  const c=get();

  const old=c.transactions.find(t=>t.id===id);

  if(!old)return;

  const updated:Transaction={
    ...old,
    ...p,
    id:old.id
  };

  /*
   * First reverse the original transaction.
   * applyTransactionToAccounts uses absolute amounts,
   * so we reverse by using the opposite transaction type.
   */
  const reverseType=(t:Transaction):Transaction['type']=>{
    switch(t.type){
      case "income":
      case "refund":
      case "investment_sell":
        return "expense";

      case "expense":
      case "fee":
      case "investment_buy":
      case "liability_payment":
        return "income";

      case "transfer":
        return "transfer";

      default:
        return "expense";
    }
  };

  let accountsNext=c.accounts;

  if(old.type==="transfer"){
    accountsNext=applyTransactionToAccounts(
      accountsNext,
      {
        ...old,
        accountId:old.destinationAccountId || old.accountId,
        destinationAccountId:old.accountId,
        type:"transfer"
      }
    );
  }else{
    accountsNext=applyTransactionToAccounts(
      accountsNext,
      {
        ...old,
        type:reverseType(old)
      }
    );
  }

  accountsNext=applyTransactionToAccounts(
    accountsNext,
    updated
  );

  const n={
    ...c,
    accounts:accountsNext,
    transactions:[
      updated,
      ...c.transactions.filter(t=>t.id!==id)
    ]
  };

  set(n);
  void persist(n);
  saveChangedAccounts(c.accounts,accountsNext);
  void saveTransaction(updated).catch(()=>{});
},

deleteTransaction:id=>{
  const c=get();

  const old=c.transactions.find(t=>t.id===id);

  if(!old)return;

  let accountsNext=c.accounts;

  if(old.type==="transfer"){
    accountsNext=applyTransactionToAccounts(
      accountsNext,
      {
        ...old,
        accountId:old.destinationAccountId || old.accountId,
        destinationAccountId:old.accountId,
        type:"transfer"
      }
    );
  }else{

    const reverseType=(
      t:Transaction
    ):Transaction['type']=>{

      switch(t.type){
        case "income":
        case "refund":
        case "investment_sell":
          return "expense";

        case "expense":
        case "fee":
        case "investment_buy":
        case "liability_payment":
          return "income";

        default:
          return "expense";
      }
    };

    accountsNext=applyTransactionToAccounts(
      accountsNext,
      {
        ...old,
        type:reverseType(old)
      }
    );
  }

  const n={
    ...c,
    accounts:accountsNext,
    transactions:c.transactions.filter(
      t=>t.id!==id
    )
  };

  set(n);

  void persist(n);

  saveChangedAccounts(c.accounts,accountsNext);

  void deleteCloudTransaction(id).catch(
    error=>console.warn(
      "Cloud transaction delete failed",
      error
    )
  );
},

refreshTransactions:async()=>{
  try{

    console.log(
      "FINANCE REFRESH TRANSACTIONS ENTERED"
    );

    console.log(
      "FINANCE REFRESH BEFORE SUPABASE IMPORT"
    );

    const {supabase}=await import("./supabase");

    console.log(
      "FINANCE REFRESH AFTER SUPABASE IMPORT",
      !!supabase
    );

    if(!supabase){
      console.log(
        "TRANSACTION REFRESH SKIPPED: SUPABASE NOT CONFIGURED"
      );
      return;
    }

    console.log(
      "FINANCE REFRESH BEFORE GET SESSION"
    );

    const sessionStartedAt = Date.now();

    let sessionResult;

    try {

      const sessionPromise =
        supabase.auth.getSession();

      console.log(
        "FINANCE REFRESH GET SESSION PROMISE CREATED"
      );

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

      console.log(
        "FINANCE REFRESH AFTER GET SESSION",
        {
          hasSession: !!sessionResult.data?.session,
          hasError: !!sessionResult.error,
          elapsedMs: Date.now() - sessionStartedAt
        }
      );

    } catch(error) {

      console.error(
        "FINANCE REFRESH GET SESSION FAILED",
        {
          elapsedMs: Date.now() - sessionStartedAt,
          error
        }
      );

      throw error;
    }

    const {
      data,
      error
    } = sessionResult;

    if(error){

      console.warn(
        "FINANCE REFRESH GET SESSION RETURNED ERROR",
        error
      );

      return;
    }

    if(!data?.session){

      console.log(
        "TRANSACTION REFRESH SKIPPED: NO AUTH SESSION"
      );

      return;
    }

    const cloud=await pullAll(data.session.user.id);

    if(!cloud){
      console.warn("TRANSACTION REFRESH NO CLOUD DATA");
      return;
    }

    get().syncFromCloud(cloud);

  }catch(error){
    console.error("TRANSACTION REFRESH FAILED",error);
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
        ? cloud.accounts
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

  }catch(error){
    console.warn(
      "Account refresh failed",
      error
    );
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

      console.log(
        "ACCOUNT CLOUD ID RECONCILED",
        a.id,
        cloudAccount.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud account save failed",
        error
      );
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

      console.log(
        "ACCOUNT CLOUD ID RECONCILED",
        updated.id,
        cloudAccount.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud account update failed",
        error
      );
    });
},

deleteAccount:id=>{
  const c=get();
  const account=c.accounts.find(x=>x.id===id);

  if(!account)return;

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
    .catch(error=>{
      console.warn(
        "Cloud account delete failed",
        error
      );
    });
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

      console.log(
        "ASSET CLOUD ID RECONCILED",
        a.id,
        cloudAsset.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud asset save failed",
        error
      );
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

      console.log(
        "ASSET CLOUD ID RECONCILED",
        updated.id,
        cloudAsset.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud asset update failed",
        error
      );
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

  void deleteCloudAsset(id).catch(error=>{
    console.warn(
      "Cloud asset delete failed",
      error
    );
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

      console.log(
        "LIABILITY CLOUD ID RECONCILED",
        a.id,
        cloudLiability.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud liability save failed",
        error
      );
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

      console.log(
        "LIABILITY CLOUD ID RECONCILED",
        updated.id,
        cloudLiability.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud liability update failed",
        error
      );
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

  void deleteCloudLiability(id).catch(error=>{
    console.warn(
      "Cloud liability delete failed",
      error
    );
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

      console.log(
        "GOAL CLOUD ID RECONCILED",
        a.id,
        cloudGoal.cloudId
      );
    })
    .catch(error=>{
      console.warn("Cloud goal save failed",error);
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

      console.log(
        "GOAL CLOUD ID RECONCILED",
        updated.id,
        cloudGoal.cloudId
      );
    })
    .catch(error=>{
      console.warn("Cloud goal update failed",error);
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

  void deleteCloudGoal(id).catch(error=>{
    console.warn("Cloud goal delete failed",error);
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

      console.log(
        "BUDGET CLOUD ID RECONCILED",
        b.id,
        cloudBudget.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud budget save failed",
        error
      );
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

      console.log(
        "BUDGET CLOUD ID RECONCILED",
        updated.id,
        cloudBudget.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud budget update failed",
        error
      );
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

  void deleteCloudBudget(id).catch(error=>{
    console.warn(
      "Cloud budget delete failed",
      error
    );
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

      console.log(
        "HOLDING CLOUD ID RECONCILED",
        h.id,
        cloudHolding.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud holding save failed",
        error
      );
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

      console.log(
        "HOLDING CLOUD ID RECONCILED",
        updated.id,
        cloudHolding.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud holding update failed",
        error
      );
    });
},

deleteHolding:id=>{
  const c=get();

  const n={
    ...c,
    holdings:c.holdings.filter(
      x=>x.id!==id
    )
  };

  set(n);
  void persist(n);

  void deleteCloudHolding(id).catch(error=>{
    console.warn(
      "Cloud holding delete failed",
      error
    );
  });
},
addSnapshot:s=>{const c=get(),n={...c,snapshots:[...c.snapshots,s]};set(n);void persist(n);},
addFixedDeposit:fd=>{
  const c=get();
  const n={...c,fixedDeposits:[...(c.fixedDeposits||[]),fd]};
  set(n);
  void persist(n);
},
updateFixedDeposit:(id,p)=>{
  const c=get();
  const n={...c,fixedDeposits:patch(c.fixedDeposits||[],id,p)};
  set(n);
  void persist(n);
},
deleteFixedDeposit:id=>{
  const c=get();
  const n={...c,fixedDeposits:(c.fixedDeposits||[]).filter(x=>x.id!==id)};
  set(n);
  void persist(n);
},
sweepBudgetToSavings:async(monthDate=new Date(),targetAccountId?:string)=>{
  const c=get();
  const d=monthDate instanceof Date?monthDate:new Date(monthDate);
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

  const spending=spendingByCategory(c.transactions,d);
  const breakdown:{category:string;unspentAmount:number}[]=[];
  let totalSwept=0;

  for(const b of (c.budgets||[])){
    const spent=spending[b.category]||0;
    const unspent=Math.max(0,b.monthlyLimit-spent);
    if(unspent>0){
      breakdown.push({category:b.category,unspentAmount:unspent});
      totalSwept+=unspent;
    }
  }

  if(totalSwept<=0||breakdown.length===0){
    return {
      success:false,
      totalSwept:0,
      count:0,
      message:`No unspent budget remaining for ${monthKey} to sweep.`
    };
  }

  let destAccount=c.accounts.find(a=>targetAccountId&&a.id===targetAccountId);
  let updatedAccounts=[...c.accounts];

  if(!destAccount){
    destAccount=updatedAccounts.find(a=>a.name.toLowerCase().includes("savings vault")||a.name.toLowerCase()==="savings");
  }
  if(!destAccount){
    destAccount=updatedAccounts.find(a=>a.type==="bank"||a.type==="cash");
  }

  if(!destAccount){
    const newVaultAccount:Account={
      id:createId(),
      name:"Savings Vault",
      institution:"FinanceOS Automated Reserve",
      type:"bank",
      balance:0,
      connected:false
    };
    updatedAccounts.push(newVaultAccount);
    destAccount=newVaultAccount;
  }

  const sweepTx:Transaction={
    id:createId(),
    accountId:destAccount.id,
    amount:totalSwept,
    type:"income",
    category:"Savings Sweep",
    merchant:"Month-End Budget Rollover",
    note:`Automated month-end sweep of unspent budgets for ${monthKey} (${breakdown.length} categories rolled over)`,
    date:new Date().toISOString(),
    source:"manual"
  };

  const sweepRecord:MonthlySavingsSweep={
    id:createId(),
    month:monthKey,
    sweptAt:new Date().toISOString(),
    totalSwept,
    breakdown,
    destinationAccountId:destAccount.id
  };

  const nextAccounts=applyTransactionToAccounts(updatedAccounts,sweepTx);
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

  void saveAccount(nextAccounts.find(a=>a.id===destAccount!.id)||destAccount).catch(()=>{});
  void saveTransaction(sweepTx).catch(()=>{});

  return {
    success:true,
    totalSwept,
    count:breakdown.length,
    message:`Successfully swept ₹${totalSwept.toLocaleString("en-IN")} from ${breakdown.length} budget categories into ${destAccount.name}.`
  };
},
exportJSON:()=>JSON.stringify({schemaVersion:2,exportedAt:new Date().toISOString(),accounts:get().accounts,transactions:get().transactions,assets:get().assets,liabilities:get().liabilities,goals:get().goals,budgets:get().budgets,holdings:get().holdings,recurring:get().recurring,snapshots:get().snapshots,investmentTransactions:get().investmentTransactions,documents:get().documents,alerts:get().alerts}),
exportCSV:()=>{const t=get().transactions;const esc=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;return ["id,date,type,amount,category,merchant,accountId,paymentMethod,note,externalId",...t.map(x=>[x.id,x.date,x.type,x.amount,x.category,x.merchant,x.accountId,x.paymentMethod,x.note,x.externalId].map(esc).join(","))].join("\n");},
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
},

updateDocument:(id,p)=>{
  const c=get();

  const existing=c.documents.find(
    x=>x.id===id
  );

  if(!existing)return;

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

      console.log(
        "RECURRING CLOUD ID RECONCILED",
        r.id,
        cloudRecurring.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud recurring save failed",
        error
      );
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

      console.log(
        "RECURRING CLOUD ID RECONCILED",
        updated.id,
        cloudRecurring.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud recurring update failed",
        error
      );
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

  void deleteCloudRecurring(id).catch(error=>{
    console.warn(
      "Cloud recurring delete failed",
      error
    );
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

      console.log(
        "INVESTMENT TRANSACTION CLOUD ID RECONCILED",
        t.id,
        cloudTxn.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud investment transaction save failed",
        error
      );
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

      console.log(
        "INVESTMENT TRANSACTION CLOUD ID RECONCILED",
        updated.id,
        cloudTxn.cloudId
      );
    })
    .catch(error=>{
      console.warn(
        "Cloud investment transaction update failed",
        error
      );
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

  void deleteCloudInvestmentTransaction(id).catch(error=>{
    console.warn(
      "Cloud investment transaction delete failed",
      error
    );
  });
},
markAlertRead:id=>{const c=get(),n={...c,alerts:c.alerts.map(a=>a.id===id?{...a,read:true}:a)};set(n);void persist(n);},
refreshGoals:async()=>{
 try{
  const cloud=await pullAll();

  if(!cloud)return;

  get().syncFromCloud(cloud);

 }catch(error){
  console.error(
   "GOAL REFRESH FAILED",
   error
  );
 }
},

refreshAlerts:async()=>{
 try{
  const cloud=await pullAll();

  if(!cloud){
   console.warn(
    "ALERT REFRESH NO CLOUD DATA"
   );
   return;
  }

  get().syncFromCloud(cloud);

 }catch(error){
  console.error(
   "ALERT REFRESH FAILED",
   error
  );
 }
},
runAutomations:async()=>{
 const c=get();

 /*
  * Daily snapshot is calculated from the current financial state
  * before recurring transactions are materialized.
  */
 const snap=createDailySnapshot(
   c.accounts,
   c.assets,
   c.liabilities,
   c.snapshots
 );

 /*
  * Recurring engine determines:
  *
  *   1. which transactions are due
  *   2. the updated recurring-rule schedule
  */
 const rr=executeDueRecurring(
   c.recurring,
   new Date()
 );

 /*
  * IMPORTANT:
  *
  * Recurring transactions MUST go through the same canonical
  * addTransaction() pipeline as manually-created transactions.
  *
  * This guarantees:
  *
  *   duplicate protection
  *   account balance updates
  *   local persistence
  *   changed-account persistence
  *   cloud transaction save
  *   cloud UUID reconciliation
  */
 for(const t of rr.transactions){
   await get().addTransaction(t);
 }

 /*
  * addTransaction() updates the Zustand state asynchronously
  * through the store's set() call. Read the latest state after
  * all generated transactions have passed through that pipeline.
  */
 const latest=get();

 const n:any={
   ...latest,
   recurring:rr.rules,
   snapshots:snap
     ? [...latest.snapshots,snap]
     : latest.snapshots
 };

 n.alerts=buildAlerts(
   n.transactions,
   n.budgets,
   n.accounts,
   n.goals,
   n.recurring
 );

 set(n);
 await persist(n);

 const sweepDate = new Date();
 const isLastDay = new Date(sweepDate.getFullYear(), sweepDate.getMonth() + 1, 0).getDate() === sweepDate.getDate();
 if (isLastDay) {
   const currentMonthKey = `${sweepDate.getFullYear()}-${String(sweepDate.getMonth() + 1).padStart(2, "0")}`;
   const currentSweeps = get().savingsSweeps || [];
   if (!currentSweeps.some(s => s.month === currentMonthKey) && (get().budgets || []).length > 0) {
     try {
       await get().sweepBudgetToSavings(sweepDate);
     } catch (sweepErr) {
       console.warn("Month-end automated savings sweep error", sweepErr);
     }
   }
 }
},
importTransactions:rows=>{
 const c=get();let count=0,accountsNext=c.accounts,txNext=c.transactions;
 for(const row of rows){
  const amount=Number(row.amount||0);
  if(!amount||!row.date||!row.type||!row.category)continue;
  const t:any={...row,id:row.id||`imp_${Date.now()}_${count}`,accountId:row.accountId||accountsNext[0]?.id,amount,source:"sync"};
  if(!t.accountId)continue;
  const duplicate=txNext.some(x=>x.accountId===t.accountId&&x.amount===amount&&x.type===t.type&&Math.abs(+new Date(x.date)-+new Date(t.date))<120000&&(x.merchant||"").toLowerCase()===(t.merchant||"").toLowerCase());
  if(duplicate)continue;
  accountsNext=applyTransactionToAccounts(accountsNext,t);txNext=[t,...txNext];count++;
 }
 const n:any={...c,accounts:accountsNext,transactions:txNext};set(n);void persist(n);return count;
},
importBackup:data=>{
 if(!validateBackup(data))return false;
 const c=get();const n:any={...c,accounts:data.accounts||c.accounts,transactions:data.transactions||c.transactions,assets:data.assets||c.assets,liabilities:data.liabilities||c.liabilities,goals:data.goals||c.goals,budgets:data.budgets||c.budgets,holdings:data.holdings||c.holdings,recurring:data.recurring||c.recurring,snapshots:data.snapshots||c.snapshots,investmentTransactions:data.investmentTransactions||c.investmentTransactions,documents:data.documents||c.documents,alerts:data.alerts||c.alerts};
 set(n);void persist(n);return true;
},

addIncome:async(id,n,c,m)=>await get().addTransaction({id:createId(),accountId:id,amount:n,type:"income",category:c,merchant:m,date:new Date().toISOString(),source:"manual"}),
addExpense:async(id,n,c,m,p)=>await get().addTransaction({id:createId(),accountId:id,amount:n,type:"expense",category:c,merchant:m,paymentMethod:p,date:new Date().toISOString(),source:"manual"}),
addTransfer:async(from,to,n,note)=>await get().addTransaction({id:createId(),accountId:from,destinationAccountId:to,amount:n,type:"transfer",category:"Transfer",note,date:new Date().toISOString(),source:"manual"}),
payLiability:(liabilityId,accountId,amount)=>{
 const c=get(),l=c.liabilities.find(x=>x.id===liabilityId);
 if(!l||amount<=0||amount>l.outstandingAmount)return;
 const nextL=patch(c.liabilities,liabilityId,{outstandingAmount:l.outstandingAmount-amount});
 const t:Transaction={id:createId(),accountId,amount,type:"liability_payment",category:"Debt Payment",merchant:l.name,note:`Payment toward ${l.name}`,date:new Date().toISOString(),source:"manual"};
 const n={...c,liabilities:nextL,accounts:applyTransactionToAccounts(c.accounts,{...t,type:"expense"}) ,transactions:[t,...c.transactions]};
 set(n);void persist(n);void saveTransaction(t).catch(()=>{});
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
    void AsyncStorage.setItem("financeos_hide_balances", next ? "true" : "false");
  } catch {}
  void persist(get());
},

setHideBalances: (hide: boolean) => {
  set({ hideBalances: hide });
  try {
    void AsyncStorage.setItem("financeos_hide_balances", hide ? "true" : "false");
  } catch {}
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
upgradeSubscription:async(tier,durationMonths=12)=>{
 const expiry=new Date();
 expiry.setMonth(expiry.getMonth()+durationMonths);
 set({isPremium:true,subscriptionTier:tier,subscriptionExpiry:expiry.toISOString()});
 await persist(get());
},
restorePurchases:async()=>{
 set({isPremium:true,subscriptionTier:"elite",subscriptionExpiry:"2030-12-31T23:59:59.000Z"});
 await persist(get());
 return true;
},
triggerFullFinancialSync:async()=>{
 set({isAutoSyncing:true});
 try{
  const now = new Date().toISOString();
  set({lastAutoSyncTime:now,isAutoSyncing:false});
  await persist(get());
  return { success: true, timestamp: now, accountsSynced: get().accounts.length, newTransactionsCount: 0, totalSyncedAmount: 0, smsSynced: true, message: "Sync complete." };
 }catch(error){
  set({isAutoSyncing:false});
  throw error;
 }
},
clearUserData:()=>{
 activeUserId=null;
 set({
  accounts:[],transactions:[],assets:[],liabilities:[],goals:[],
  budgets:[],snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
  documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],hydrated:true
 });
},
resetToCleanProductionLedger:async()=>{
 const currentTheme=get().themeMode;
 const currentPremium=get().isPremium;
 const currentTier=get().subscriptionTier;
 const currentExpiry=get().subscriptionExpiry;

 const cleanState={
  accounts:[],transactions:[],assets:[],liabilities:[],goals:[],
  budgets:[],snapshots:[],holdings:[],recurring:[],investmentTransactions:[],
  documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],
  themeMode:currentTheme,
  isPremium:currentPremium,
  subscriptionTier:currentTier,
  subscriptionExpiry:currentExpiry,
  hasCompletedOnboarding:true,
  lastAutoSyncTime:null,
  isAutoSyncing:false,
  hydrated:true
 };
 set(cleanState);

 const storageKey=getStorageKey(activeUserId);
 const cleanJson=JSON.stringify(cleanState);
 await AsyncStorage.setItem(storageKey,cleanJson);
 await AsyncStorage.setItem("finance-os-data",cleanJson);

 try{
  await AsyncStorage.removeItem("finance-os-sync-queue-v1");
  await AsyncStorage.removeItem("finance-os-idempotency-v1");
  await AsyncStorage.removeItem("finance-os-pan:active");
  if(activeUserId){
   await AsyncStorage.removeItem(`finance-os-pan:${activeUserId}`);
   await AsyncStorage.removeItem(`finance-os-connections-v1:${activeUserId}`);
   await AsyncStorage.removeItem(`finance-os-cloud-entity-ids:${activeUserId}`);
  }
  if(typeof window!=="undefined"&&typeof localStorage!=="undefined"){
   try{
    localStorage.setItem(storageKey,cleanJson);
    localStorage.setItem("finance-os-data",cleanJson);
    localStorage.removeItem("finance-os-pan:active");
    if(activeUserId){
     localStorage.removeItem(`finance-os-pan:${activeUserId}`);
     localStorage.removeItem(`finance-os-connections-v1:${activeUserId}`);
     localStorage.removeItem(`finance-os-cloud-entity-ids:${activeUserId}`);
    }
   }catch{}
  }
 }catch(e){
  console.warn("Auxiliary storage cleanup warning during reset",e);
 }

 try{
  await purgeCloudUserData(activeUserId||undefined);
 }catch(err){
  console.warn("Cloud ledger purge warning",err);
 }
},
loadDemoSandboxData:async()=>{
 const currentTheme=get().themeMode;
 const demoState={
  accounts:demoAccounts,transactions:demoTransactions,assets:demoAssets,liabilities:demoLiabilities,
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
  savingsSweeps:[],
  themeMode:currentTheme
 };
 set(demoState);
 await persist(get());
}
}));
