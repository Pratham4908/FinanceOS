import { logger } from "./logger";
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
  purgeCloudUserData,
  setCloudUserScope
} from "./cloud";
import {
  getPrivateStorageKey,
  setPrivateStorageUserId,
} from "./privateStorage";
import {
  readSecureLedger,
  writeSecureLedger,
} from "./secureLedgerStorage";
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
 triggerFullFinancialSync:()=>Promise<FullFinancialSyncResult>;
 hydrate:(userId?:string)=>Promise<void>;syncFromCloud:(cloud:any)=>void;
 addTransaction:(t:Transaction)=>Promise<void>;
  updateTransaction:(id:string,p:Partial<Transaction>)=>void;
  deleteTransaction:(id:string)=>void;
  refreshTransactions:()=>Promise<void>;
  refreshAccounts:()=>Promise<void>;
 addAccount:(a:Account)=>void;updateAccount:(id:string,p:Partial<Account>)=>void;deleteAccount:(id:string)=>boolean;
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

const persist=async(s:State)=>writeSecureLedger(getStorageKey(),{
accounts:s.accounts,transactions:s.transactions,assets:s.assets,liabilities:s.liabilities,goals:s.goals,
budgets:s.budgets,snapshots:s.snapshots,holdings:s.holdings,recurring:s.recurring,investmentTransactions:s.investmentTransactions,documents:s.documents,alerts:s.alerts,fixedDeposits:s.fixedDeposits||[],savingsSweeps:s.savingsSweeps||[],
themeMode:s.themeMode,hideBalances:s.hideBalances,isPremium:s.isPremium,subscriptionTier:s.subscriptionTier,subscriptionExpiry:s.subscriptionExpiry,lastAutoSyncTime:s.lastAutoSyncTime,hasCompletedOnboarding:s.hasCompletedOnboarding});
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
        logger.warn("Cloud account balance save failed");
      });
    }
  }
};

export const useFinanceStore=create<State>((set,get)=>({
accounts:defaultInitialAccounts,transactions:defaultInitialTransactions,assets:defaultInitialAssets,liabilities:defaultInitialLiabilities,
goals:defaultInitialGoals,budgets:defaultInitialBudgets,
snapshots:[],holdings:[],recurring:[],investmentTransactions:[],documents:[],alerts:[],fixedDeposits:[],savingsSweeps:[],hydrated:false,
themeMode:getInitialTheme(),hideBalances:false,hasCompletedOnboarding:false,isPremium:false,subscriptionTier:"free",subscriptionExpiry:null,lastAutoSyncTime:null,isAutoSyncing:false,

hydrate:async(userId?:string)=>{
 if(userId!==undefined){setActiveUserId(userId);}
 const storageKey=getStorageKey(activeUserId);
 let d: any = null;
 try {
  const loaded = await readSecureLedger(storageKey);
  d = loaded.data;
 } catch {
  logger.warn("Encrypted ledger read failed; falling back to clean hydrate");
  d = null;
 }
 const savedThemeKey=await AsyncStorage.getItem(THEME_STORAGE_KEY);

 if(d){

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
   hasCompletedOnboarding: d.hasCompletedOnboarding !== undefined ? !!d.hasCompletedOnboarding : false,
   hydrated:true
  });

  await writeSecureLedger(
   storageKey,
   {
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
    isPremium: false,
    subscriptionTier: "free",
    subscriptionExpiry: null,
    themeMode
   }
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

 logger.info("FINANCE SYNCFROMCLOUD ENTERED");

 if(!cloud){

   logger.info("FINANCE SYNCFROMCLOUD NO CLOUD DATA");

   return;
 }

 const c=get();

 logger.info("FINANCE SYNCFROMCLOUD LOCAL COUNTS");

 logger.info("FINANCE SYNCFROMCLOUD CLOUD COUNTS");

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

 logger.info("FINANCE SYNCFROMCLOUD BEFORE TRANSACTION RECONCILIATION");

 const cloudTransactions=
   (cloud.transactions||[])
     .map(normalizeTransaction);

 logger.info("FINANCE SYNCFROMCLOUD AFTER TRANSACTION NORMALIZATION");

 const tx=reconcileTransactions(
   c.transactions,
   cloudTransactions
 );

 logger.info("FINANCE SYNCFROMCLOUD AFTER TRANSACTION RECONCILIATION");

 logger.info("RECONCILIATION DETAILS");

 const ac=reconcileAccounts(
   c.accounts,
   cloud.accounts||[]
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

 logger.info("FINANCE SYNCFROMCLOUD BEFORE FINAL STATE BUILD");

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

 logger.info("FINANCE SYNCFROMCLOUD AFTER FINAL STATE BUILD");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE STORE SET");

 set(n);

 logger.info("FINANCE SYNCFROMCLOUD AFTER STORE SET");

 logger.info("FINANCE SYNCFROMCLOUD BEFORE PERSIST INVOCATION");

 void persist(n);

 logger.info("FINANCE SYNCFROMCLOUD AFTER PERSIST INVOCATION");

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

   logger.info("FINANCE LOCAL ONLY TRANSACTION BEFORE UPLOAD");

   void saveTransaction(
     localOnlyTransaction
   ).then(()=>{

     logger.info("LOCAL ONLY TRANSACTION UPLOADED");

   }).catch(error=>{

     logger.warn("LOCAL ONLY TRANSACTION UPLOAD FAILED");

   });
 }
},

addTransaction:async t=>{

 logger.info("FINANCE ADD TRANSACTION ENTERED");


 const c=get();

 if(!t?.accountId){
  logger.error("ADD TRANSACTION REJECTED: MISSING ACCOUNT");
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
   logger.info("RECURRING TRANSACTION DUPLICATE SKIPPED");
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

 logger.info("FINANCE ADD TRANSACTION BEFORE LOCAL STATE");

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

    logger.info("FINANCE ADD TRANSACTION BEFORE SAVE TRANSACTION");

    await saveTransaction(t);

    logger.info("FINANCE ADD TRANSACTION AFTER SAVE TRANSACTION");

  }catch(error){
    logger.error("SAVE TRANSACTION FAILED (ENQUEUING FOR SYNC)");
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
    error=>logger.warn("Cloud transaction delete failed")
  );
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

    const sessionStartedAt = Date.now();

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

    get().syncFromCloud(cloud);

  }catch(error){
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
    .catch(error=>{
      logger.warn("Cloud account save failed");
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
    .catch(error=>{
      logger.warn("Cloud account update failed");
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
  const hasSweepReferences=(c.savingsSweeps||[]).some(sweep=>sweep.destinationAccountId===id);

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
    .catch(error=>{
      logger.warn("Cloud account delete failed");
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
    .catch(error=>{
      logger.warn("Cloud asset save failed");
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
    .catch(error=>{
      logger.warn("Cloud asset update failed");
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
    logger.warn("Cloud asset delete failed");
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
    .catch(error=>{
      logger.warn("Cloud liability save failed");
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
    .catch(error=>{
      logger.warn("Cloud liability update failed");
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
    logger.warn("Cloud liability delete failed");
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
    .catch(error=>{
      logger.warn("Cloud goal save failed");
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
    .catch(error=>{
      logger.warn("Cloud goal update failed");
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
    logger.warn("Cloud goal delete failed");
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
    .catch(error=>{
      logger.warn("Cloud budget save failed");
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
    .catch(error=>{
      logger.warn("Cloud budget update failed");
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
    logger.warn("Cloud budget delete failed");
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
    .catch(error=>{
      logger.warn("Cloud holding save failed");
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
    .catch(error=>{
      logger.warn("Cloud holding update failed");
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
    logger.warn("Cloud holding delete failed");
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

      logger.info("RECURRING CLOUD ID RECONCILED");
    })
    .catch(error=>{
      logger.warn("Cloud recurring save failed");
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
    .catch(error=>{
      logger.warn("Cloud recurring update failed");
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
    logger.warn("Cloud recurring delete failed");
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
    .catch(error=>{
      logger.warn("Cloud investment transaction save failed");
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
    .catch(error=>{
      logger.warn("Cloud investment transaction update failed");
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
    logger.warn("Cloud investment transaction delete failed");
  });
},
markAlertRead:id=>{const c=get(),n={...c,alerts:c.alerts.map(a=>a.id===id?{...a,read:true}:a)};set(n);void persist(n);},
refreshGoals:async()=>{
 try{
  const cloud=await pullAll();

  if(!cloud)return;

  get().syncFromCloud(cloud);

 }catch(error){
  logger.error("GOAL REFRESH FAILED");
 }
},

refreshAlerts:async()=>{
 try{
  const cloud=await pullAll();

  if(!cloud){
   logger.warn("ALERT REFRESH NO CLOUD DATA");
   return;
  }

  get().syncFromCloud(cloud);

 }catch(error){
  logger.error("ALERT REFRESH FAILED");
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
       logger.warn("Month-end automated savings sweep error");
     }
   }
 }
},
importTransactions:rows=>{
 const c=get();let count=0,accountsNext=c.accounts,txNext=c.transactions;
 const transactionTypes=new Set(["income","expense","transfer","investment_buy","investment_sell","refund","fee","liability_payment"]);
 for(const row of rows){
  const amount=Number(row.amount);
  if(!Number.isFinite(amount)||amount<=0||typeof row.date!=="string"||!Number.isFinite(new Date(row.date).getTime())||!transactionTypes.has(String(row.type))||typeof row.category!=="string"||!row.category.trim())continue;
  const accountId=row.accountId|| (accountsNext.length===1?accountsNext[0].id:undefined);
  if(!accountId||!accountsNext.some(account=>account.id===accountId))continue;
  const t:Transaction={...row,id:row.id||createId(),accountId,amount,type:row.type as Transaction["type"],category:row.category.trim(),date:row.date,source:"sync"};
  const duplicate=Boolean(t.externalId&&txNext.some(x=>x.externalId===t.externalId))||txNext.some(x=>x.accountId===t.accountId&&x.amount===amount&&x.type===t.type&&Math.abs(+new Date(x.date)-+new Date(t.date))<120000&&(x.merchant||"").toLowerCase()===(t.merchant||"").toLowerCase());
  if(duplicate)continue;
  accountsNext=applyTransactionToAccounts(accountsNext,t);txNext=[t,...txNext];count++;
 }
 if(count>0){const n:any={...c,accounts:accountsNext,transactions:txNext};set(n);void persist(n);}
 return count;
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
 await writeSecureLedger(storageKey,cleanState);
 await writeSecureLedger("finance-os-data",cleanState);

 try{
  await AsyncStorage.removeItem(getPrivateStorageKey("finance-os-sync-queue-v1", activeUserId));
  await AsyncStorage.removeItem(getPrivateStorageKey("finance-os-idempotency-v1", activeUserId));
  await AsyncStorage.removeItem("finance-os-sync-queue-v1");
  await AsyncStorage.removeItem("finance-os-idempotency-v1");
  await AsyncStorage.removeItem(getPrivateStorageKey("finance-os-connections-v1", activeUserId));
  await AsyncStorage.removeItem(getPrivateStorageKey("finance-os-cloud-entity-ids", activeUserId));
  await AsyncStorage.removeItem("finance-os-connections-v1");
  await AsyncStorage.removeItem("finance-os-cloud-entity-ids");
  await AsyncStorage.removeItem("finance-os-pan:active");
  if(activeUserId){
   await AsyncStorage.removeItem(`finance-os-pan:${activeUserId}`);
   await AsyncStorage.removeItem(`finance-os-connections-v1:${activeUserId}`);
   await AsyncStorage.removeItem(`finance-os-cloud-entity-ids:${activeUserId}`);
  }
  if(typeof window!=="undefined"&&typeof localStorage!=="undefined"){
   try{


    localStorage.removeItem("finance-os-pan:active");
    if(activeUserId){
     localStorage.removeItem(`finance-os-pan:${activeUserId}`);
     localStorage.removeItem(`finance-os-connections-v1:${activeUserId}`);
     localStorage.removeItem(`finance-os-cloud-entity-ids:${activeUserId}`);
    }
   }catch{}
  }
 }catch(e){
  logger.warn("Auxiliary storage cleanup warning during reset");
 }

 try{
  await purgeCloudUserData(activeUserId||undefined);
 }catch(err){
  logger.warn("Cloud ledger purge warning");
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
