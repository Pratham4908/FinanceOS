import { logger } from "./logger";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {supabase} from "./supabase";
import { getPrivateStorageKey } from "./privateStorage";

async function userId(){

  logger.info("FINANCE CLOUD USERID ENTERED");

  if(!supabase){

    logger.info("FINANCE CLOUD USERID NO SUPABASE");

    return null;
  }

  const startedAt = Date.now();

  logger.info("FINANCE CLOUD USERID BEFORE GET SESSION");

  let sessionResult;

  try{

    const sessionStartedAt=Date.now();

    const sessionPromise =
      supabase.auth.getSession();

    logger.info("FINANCE CLOUD GET SESSION PROMISE CREATED");

    const sessionTimeout =
      new Promise<never>((_,reject)=>{

        setTimeout(()=>{

          reject(
            new Error(
              "FINANCE GET SESSION TIMEOUT AFTER 10000MS"
            )
          );

        },10000);

      });

    sessionResult =
      await Promise.race([
        sessionPromise,
        sessionTimeout
      ]);

    logger.info("FINANCE CLOUD USERID AFTER GET SESSION");

  }catch(error){

    logger.error("FINANCE CLOUD USERID GET SESSION FAILED");

    throw error;
  }

  logger.info("FINANCE CLOUD USERID BEFORE GET USER");

  let result;

  try{

    const userStartedAt=Date.now();

    const userPromise =
      supabase.auth.getUser();

    logger.info("FINANCE CLOUD GET USER PROMISE CREATED");

    const userTimeout =
      new Promise<never>((_,reject)=>{

        setTimeout(()=>{

          reject(
            new Error(
              "FINANCE GET USER TIMEOUT AFTER 10000MS"
            )
          );

        },10000);

      });

    result =
      await Promise.race([
        userPromise,
        userTimeout
      ]);

    logger.info("FINANCE CLOUD USERID AFTER GET USER");

  }catch(error){

    logger.error("FINANCE CLOUD USERID GET USER FAILED");

    throw error;
  }

  if(result.error){

    logger.error("FINANCE CLOUD USERID GET USER RETURNED ERROR");

    throw result.error;
  }

  const uid =
    result.data?.user?.id??null;

  logger.info("FINANCE CLOUD USERID RETURNED");

  return uid;
}

const cloudAccountIds=new Map<string,string>();
const cloudEntityIds=new Map<string,string>();

const CLOUD_ENTITY_IDS_STORAGE_KEY =
  "finance-os-cloud-entity-ids";

let cloudEntityIdsHydrated=false;
let cloudUserScope:string|null=null;

export function setCloudUserScope(userId:string|null){
  if(cloudUserScope===userId)return;

  cloudUserScope=userId;
  cloudAccountIds.clear();
  cloudEntityIds.clear();
  cloudEntityIdsHydrated=false;
}

function isUuid(value:any){
  return typeof value==="string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function rememberCloudAccountId(
  localId:string,
  cloudId:string
){
  if(!localId || !isUuid(cloudId)){
    return;
  }

  cloudAccountIds.set(localId,cloudId);

  /*
   * Account IDs are part of the cloud identity map.
   *
   * Provider/legacy accounts can have local IDs such as
   * "a1" while Supabase requires UUID account IDs.
   *
   * Persist the mapping so a cold app restart does not
   * lose the relationship between the local account and
   * its Supabase account.
   */
  cloudEntityIds.set(
    `account:${localId}`,
    cloudId
  );

  void persistCloudEntityIds();
}

export async function hydrateCloudEntityIds(){
  const scope=cloudUserScope;
  const storageKey=getPrivateStorageKey(
    CLOUD_ENTITY_IDS_STORAGE_KEY,
    scope
  );

  try{
    const raw=await AsyncStorage.getItem(
      storageKey
    );

    if(cloudUserScope!==scope)return;

    if(!raw){
      cloudEntityIdsHydrated=true;
      return;
    }

    const parsed=JSON.parse(raw);

    if(parsed && typeof parsed==="object"){
      for(const [key,value] of Object.entries(parsed)){
        if(
          typeof key==="string" &&
          typeof value==="string" &&
          isUuid(value)
        ){
          cloudEntityIds.set(key,value);
        }
      }
    }

    cloudEntityIdsHydrated=true;

    logger.info("CLOUD ENTITY ID MAP HYDRATED");
  }catch(error){
    logger.warn("CLOUD ENTITY ID MAP HYDRATION FAILED");

    cloudEntityIdsHydrated=true;
  }
}

async function persistCloudEntityIds(){
  const storageKey=getPrivateStorageKey(
    CLOUD_ENTITY_IDS_STORAGE_KEY,
    cloudUserScope
  );

  try{
    const object=Object.fromEntries(
      cloudEntityIds.entries()
    );

    await AsyncStorage.setItem(
      storageKey,
      JSON.stringify(object)
    );
  }catch(error){
    logger.warn("CLOUD ENTITY ID MAP PERSIST FAILED");
  }
}

export function rememberCloudEntityId(
  entity:string,
  localId:string,
  cloudId:string
){
  if(entity && localId && isUuid(cloudId)){
    cloudEntityIds.set(
      `${entity}:${localId}`,
      cloudId
    );

    void persistCloudEntityIds();
  }
}

export async function resolveCloudEntityId(
  entity:string,
  localId:string
):Promise<string>{

  if(!cloudEntityIdsHydrated){
    await hydrateCloudEntityIds();
  }

  if(isUuid(localId)){
    return localId;
  }

  const cached=cloudEntityIds.get(
    `${entity}:${localId}`
  );

  if(cached){
    return cached;
  }

  throw new Error(
    `Cloud ${entity} UUID not resolved for local ID ${localId}`
  );
}

function normalizeDate(value:any){
  if(!value)return null;

  const v=String(value).trim();

  if(/^\d{4}$/.test(v)){
    return `${v}-01-01`;
  }

  if(/^\d{4}-\d{2}$/.test(v)){
    return `${v}-01`;
  }

  if(/^\d{4}-\d{2}-\d{2}$/.test(v)){
    return v;
  }

  const parsed=new Date(v);

  if(Number.isNaN(parsed.getTime())){
    return null;
  }

  return parsed.toISOString().slice(0,10);
}

export async function saveAccount(account:any){
  const uid=await userId();

  if(!uid)return;

  const isUuid=(value:any)=>{
    return typeof value==="string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  };

  /*
   * Supabase account IDs are UUIDs.
   *
   * Finance OS may intentionally use local IDs such as
   * provider_mock_bank_primary. Never send those IDs into
   * the UUID primary-key column.
   *
   * For provider/legacy accounts, resolve the existing
   * cloud account by name. If none exists, let Supabase
   * generate a UUID.
   */
  let cloudId:string|undefined;

  if(isUuid(account?.id)){
    cloudId=String(account.id);
  }else{
    const existing=await supabase!
      .from("accounts")
      .select("id")
      .eq("user_id",uid)
      .eq("name",account?.name||"Account")
      .limit(1);

    if(existing.error)throw existing.error;

    cloudId=existing.data?.[0]?.id;
  }

  const row:any={
    user_id:uid,
    name:account?.name||"Account",
    institution:account?.institution||"",
    type:account?.type||"bank",
    balance:Number(account?.balance||0),
    currency:account?.currency||"INR",
    connected:!!account?.connected,
    archived:!!account?.archived,
    last_synced_at:account?.lastSyncedAt||null
  };

  /*
   * Only send id when it is a valid UUID or when an
   * existing cloud account was resolved.
   */
  if(cloudId){
    row.id=cloudId;
  }

  logger.info("SAVE ACCOUNT CLOUD REQUEST");

  const response=await supabase!
    .from("accounts")
    .upsert(row)
    .select("id")
    .single();

  if(response.error){
    logger.warn("SAVE ACCOUNT CLOUD ERROR");
    throw response.error;
  }

  const localId=String(account?.id||"");
  const resolvedCloudId=String(response.data.id);

  rememberCloudAccountId(localId,resolvedCloudId);

  logger.info("SAVE ACCOUNT CLOUD RESULT");

  return {
    localId,
    cloudId:resolvedCloudId
  };
}

export async function resolveCloudAccountId(
  localId:string
):Promise<string>{

  if(!localId){
    throw new Error(
      "Cloud account UUID cannot be resolved from an empty local account ID"
    );
  }

  /*
   * The account map is persisted together with the generic
   * cloud entity map. Hydrate it once before resolving a
   * legacy/provider account ID.
   */
  if(!cloudEntityIdsHydrated){
    await hydrateCloudEntityIds();
  }

  const cached=cloudAccountIds.get(localId);

  if(cached){
    return cached;
  }

  const persisted=cloudEntityIds.get(
    `account:${localId}`
  );

  if(persisted && isUuid(persisted)){
    cloudAccountIds.set(localId,persisted);
    return persisted;
  }

  // Generate or retrieve an existing cloud ID for this local account
  try {
    const { useFinanceStore } = await import("./store");
    const localAccount = useFinanceStore.getState().accounts.find(a => a.id === localId);
    if (localAccount) {
      const saved = await saveAccount(localAccount);
      if (saved?.cloudId) {
        cloudAccountIds.set(localId, saved.cloudId);
        return saved.cloudId;
      }
    }
  } catch (err) {
    logger.warn("Account self-resolution fallback notice:");
  }

  // If this looks like a valid UUID, preserve it directly without generating a fake fallback
  if (isUuid(localId)) {
    cloudAccountIds.set(localId, localId);
    return localId;
  }

  throw new Error(
    `Cloud account UUID not resolved for local account ${localId}`
  );
}


export async function deleteAccount(id:string){
  const uid=await userId();

  if(!uid)return;

  /*
   * Supabase accounts.id is UUID.
   *
   * Store normally resolves local account IDs before
   * calling this function, but keep this cloud boundary
   * defensive so a legacy/local ID can never reach the
   * UUID column.
   */
  if(!isUuid(id)){
    logger.info("SKIP CLOUD ACCOUNT DELETE — LEGACY LOCAL ID");
    return;
  }

  logger.info("DELETE ACCOUNT CLOUD REQUEST");

  const {data,error}=await supabase!
    .from("accounts")
    .delete()
    .eq("id",id)
    .eq("user_id",uid)
    .select("id");

  if(error){
    logger.warn("DELETE ACCOUNT CLOUD ERROR");
    throw error;
  }

  logger.info("DELETE ACCOUNT CLOUD RESULT");
}

export async function saveBudget(budget:any){
  const uid=await userId();

  if(!uid)return;

  /*
   * Supabase budgets.id is UUID.
   *
   * Older local budgets may have IDs such as:
   *   b1
   *   b2
   *
   * Never send those legacy IDs into the UUID column.
   * When the local ID is not a UUID, omit it and let
   * Supabase generate a UUID.
   */
  const rollover = Boolean(budget.rollover);
  const row:any={
    user_id:uid,
    category:budget.category,
    monthly_limit:budget.monthlyLimit,
    rollover,
    unused_action:budget.unusedAction ?? (rollover ? "carry_over" : "none"),
  };

  if(isUuid(budget?.id)){
    row.id=String(budget.id);
  }

  logger.info("SAVE BUDGET CLOUD ROW");

  const {data,error}=await supabase!
    .from("budgets")
    .upsert(row)
    .select()
    .single();

  if(error)throw error;

  const localId=String(budget?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "budget",
    localId,
    cloudId
  );

  logger.info("SAVE BUDGET CLOUD RESULT");

  return {
    localId,
    cloudId
  };
}

export async function deleteBudget(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "budget",
    id
  );

  logger.info("DELETE BUDGET CLOUD REQUEST");

  const {data,error}=await supabase!
    .from("budgets")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid)
    .select("id");

  if(error){
    logger.warn("DELETE BUDGET CLOUD ERROR");
    throw error;
  }

  logger.info("DELETE BUDGET CLOUD RESULT");
}

export async function saveLiability(liability:any){
  const uid=await userId();

  if(!uid)return;

  const row:any={
    user_id:uid,
    name:liability.name,
    original_amount:liability.originalAmount,
    outstanding_amount:liability.outstandingAmount
  };

  if(isUuid(liability?.id)){
    row.id=String(liability.id);
  }

  const {data,error}=await supabase!
    .from("liabilities")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(liability?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "liability",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteLiability(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "liability",
    id
  );

  const {error}=await supabase!
    .from("liabilities")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid);

  if(error)throw error;
}

export async function saveAsset(asset:any){
  const uid=await userId();

  if(!uid)return;

  const row:any={
    user_id:uid,
    name:asset.name,
    type:asset.type,
    purchase_value:asset.purchaseValue,
    current_value:asset.currentValue,
    purchase_date:normalizeDate(asset.purchaseDate)
  };

  if(isUuid(asset?.id)){
    row.id=String(asset.id);
  }

  const {data,error}=await supabase!
    .from("assets")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(asset?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "asset",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteAsset(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "asset",
    id
  );

  const {data,error}=await supabase!
    .from("assets")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid)
    .select("id");

  if(error)throw error;
}

export async function saveHolding(holding:any){
  const uid=await userId();

  if(!uid)return;

  const row:any={
    user_id:uid,
    symbol:holding.symbol,
    name:holding.name,
    quantity:holding.quantity,
    average_cost:holding.averageCost,
    current_price:holding.currentPrice,
    asset_class:holding.assetClass,
    currency:holding.currency
  };

  if(isUuid(holding?.id)){
    row.id=String(holding.id);
  }

  const {data,error}=await supabase!
    .from("holdings")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(holding?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "holding",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteHolding(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "holding",
    id
  );

  const {error}=await supabase!
    .from("holdings")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid);

  if(error)throw error;
}

export async function saveInvestmentTransaction(t:any){
  const uid=await userId();

  if(!uid)return;

  const holdingId=await resolveCloudEntityId(
    "holding",
    String(t.holdingId)
  );

  const row:any={
    user_id:uid,
    holding_id:holdingId,
    transaction_date:t.date,
    type:t.type,
    quantity:t.quantity,
    price:t.price,
    fees:t.fees,
    note:t.note||null
  };

  if(isUuid(t?.id)){
    row.id=String(t.id);
  }

  const {data,error}=await supabase!
    .from("investment_transactions")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(t?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "investment_transaction",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteInvestmentTransaction(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "investment_transaction",
    id
  );

  const {error}=await supabase!
    .from("investment_transactions")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid);

  if(error)throw error;
}

export async function saveRecurring(rule:any){
  const uid=await userId();

  if(!uid)return;

  let accountId:string|null=null;

  if(rule?.accountId){
    accountId=await resolveCloudAccountId(
      String(rule.accountId)
    );
  }

  const row:any={
    user_id:uid,
    name:rule.name,
    account_id:accountId,
    amount:rule.amount,
    type:rule.type,
    category:rule.category,
    merchant:rule.merchant||null,
    frequency:rule.frequency,
    next_run:rule.nextRun,
    active:rule.active
  };

  if(isUuid(rule?.id)){
    row.id=String(rule.id);
  }

  const {data,error}=await supabase!
    .from("recurring_rules")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(rule?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "recurring",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteRecurring(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "recurring",
    id
  );

  const {error}=await supabase!
    .from("recurring_rules")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid);

  if(error)throw error;
}

export async function saveGoal(goal:any){
  const uid=await userId();

  if(!uid)return;

  const row:any={
    user_id:uid,
    name:goal.name,
    target:goal.target,
    current:goal.current,
    deadline:goal.deadline||null
  };

  if(isUuid(goal?.id)){
    row.id=String(goal.id);
  }

  const {data,error}=await supabase!
    .from("goals")
    .upsert(row)
    .select("id")
    .single();

  if(error)throw error;

  const localId=String(goal?.id||"");
  const cloudId=String(data.id);

  rememberCloudEntityId(
    "goal",
    localId,
    cloudId
  );

  return {
    localId,
    cloudId
  };
}

export async function deleteGoal(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "goal",
    id
  );

  const {error}=await supabase!
    .from("goals")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid);

  if(error)throw error;
}

export async function saveTransaction(t:any){

  const saveStartedAt=Date.now();

  logger.info("FINANCE SAVE TRANSACTION ENTERED");

  logger.info("FINANCE SAVE TRANSACTION BEFORE USER ID");

  const uid=await userId();

  logger.info("FINANCE SAVE TRANSACTION AFTER USER ID");

  if(!uid){
    logger.error("SAVE TRANSACTION NO USER");
    return;
  }

  if(!t?.accountId){
    logger.error("SAVE TRANSACTION REJECTED: MISSING ACCOUNT");

    throw new Error(
      `Transaction ${t?.id||"<unknown>"} has no accountId`
    );
  }

  logger.info("FINANCE SAVE TRANSACTION BEFORE ACCOUNT RESOLUTION");

  let cloudAccountId=
    await resolveCloudAccountId(
      String(t.accountId)
    );

  logger.info("FINANCE SAVE TRANSACTION AFTER ACCOUNT RESOLUTION");

  let destinationCloudId:string|null=null;

  if(t.destinationAccountId){
    destinationCloudId=
      await resolveCloudAccountId(
        String(t.destinationAccountId)
      );
  }

  const row:any={
    user_id:uid,
    account_id:cloudAccountId,
    destination_account_id:destinationCloudId,
    amount:t.amount,
    type:t.type,
    category:t.category??null,
    subcategory:t.subcategory??null,
    merchant:t.merchant??null,
    description:t.note??null,
    note:t.note??null,
    receipt_uri:t.receiptUri??null,
    payment_method:t.paymentMethod??null,
    currency:t.currency??"INR",
    tags:Array.isArray(t.tags)?t.tags:[],
    transaction_date:t.date,
    source:t.source,
    external_id:t.externalId??null
  };

  if(isUuid(t.id)){
    row.id=String(t.id);
  }

  logger.info("FINANCE SAVE TRANSACTION BEFORE SUPABASE UPSERT");

  const response=await supabase!
    .from("transactions")
    .upsert(row)
    .select("id")
    .single();

  logger.info("FINANCE SAVE TRANSACTION AFTER SUPABASE UPSERT");

  if(response.error){
    logger.error("SAVE TRANSACTION SUPABASE ERROR");

    if (String(response.error.message || "").includes("transactions_account_id_fkey")) {
      const { useFinanceStore } = await import("./store");
      const acc =
        useFinanceStore.getState().accounts.find(a => a.id === t.accountId) ||
        useFinanceStore.getState().archivedAccounts?.find(a => a.id === t.accountId);
      if (acc) {
        logger.info("Self-healing missing parent account for transaction:");
        const savedAccount = await saveAccount(acc);
        if (savedAccount?.cloudId) {
          cloudAccountId = savedAccount.cloudId;
          row.account_id = savedAccount.cloudId;
        }
        const retryRes = await supabase!.from("transactions").upsert(row).select("id").single();
        if (!retryRes.error) {
          const localId = String(t?.id || "");
          const retryCloudId = retryRes.data?.id ? String(retryRes.data.id) : localId;
          if (isUuid(retryCloudId)) {
            rememberCloudEntityId("transaction", localId, retryCloudId);
          }
          logger.info("Successfully self-healed and saved transaction after account provisioning");
          return { localId, cloudId: retryCloudId };
        }
      }
    }

    throw response.error;
  }

  const localId=String(t?.id||"");

  let cloudId=response.data?.id?String(response.data.id):localId;

  if(!isUuid(cloudId)){
    let lookupQuery=supabase!
      .from("transactions")
      .select("id")
      .eq("user_id",uid)
      .eq("account_id",cloudAccountId)
      .eq("amount",t.amount)
      .eq("transaction_date",t.date)
      .eq("type",t.type);

    lookupQuery = t.externalId
      ? lookupQuery.eq("external_id", t.externalId)
      : lookupQuery.is("external_id", null);

    const lookup=await lookupQuery.limit(1);

    if(lookup.error)throw lookup.error;

    if(lookup.data?.[0]?.id){
      cloudId=String(lookup.data[0].id);
    }
  }

  if(isUuid(cloudId)){
    rememberCloudEntityId(
      "transaction",
      localId,
      cloudId
    );
  }

  logger.info("SAVE TRANSACTION SUCCESS");

  return {
    localId,
    cloudId
  };
}

export async function deleteTransaction(id:string){
  const uid=await userId();

  if(!uid)return;

  const cloudId=await resolveCloudEntityId(
    "transaction",
    id
  );

  logger.info("DELETE TRANSACTION CLOUD REQUEST");

  const {data,error}=await supabase!
    .from("transactions")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid)
    .select("id");

  if(error){
    logger.warn("DELETE TRANSACTION CLOUD ERROR");
    throw error;
  }

  logger.info("DELETE TRANSACTION CLOUD RESULT");
}

export async function saveFixedDeposit(fd: any) {
  const uid = await userId();
  if (!uid) return;
  const row: any = {
    user_id: uid,
    bank_name: String(fd.bankName || "Bank"),
    account_number_last4: fd.accountNumber ?? null,
    deposit_amount: Number(fd.depositAmount || 0),
    interest_rate: Number(fd.interestRate || 0),
    compounding_frequency: fd.compoundingFrequency || "quarterly",
    start_date: normalizeDate(fd.startDate) || new Date().toISOString().slice(0, 10),
    tenure_months: Number(fd.tenureMonths || 12),
    maturity_date: normalizeDate(fd.maturityDate) || new Date().toISOString().slice(0, 10),
    maturity_amount: Number(fd.maturityAmount || 0),
    periodic_payout_amount: fd.periodicPayoutAmount ?? null,
    auto_renewal: Boolean(fd.autoRenewal),
    payout_option: fd.payoutOption || "cumulative",
    tax_saver_80c: Boolean(fd.taxSaver80C),
    notes: fd.notes ?? null,
  };
  if (isUuid(fd?.id)) row.id = String(fd.id);
  const { data, error } = await supabase!.from("fixed_deposits").upsert(row).select("id").single();
  if (error) throw error;
  const localId = String(fd?.id || "");
  const cloudId = String(data.id);
  rememberCloudEntityId("fixed_deposit", localId, cloudId);
  return { localId, cloudId };
}

export async function deleteFixedDeposit(id: string) {
  const uid = await userId();
  if (!uid) return;
  const cloudId = await resolveCloudEntityId("fixed_deposit", id);
  const { error } = await supabase!.from("fixed_deposits").delete().eq("id", cloudId).eq("user_id", uid);
  if (error) throw error;
}

export async function saveSavingsSweep(sweep: any) {
  const uid = await userId();
  if (!uid) return;
  const destinationCloudId = sweep?.destinationAccountId
    ? await resolveCloudAccountId(String(sweep.destinationAccountId))
    : null;
  const row: any = {
    user_id: uid,
    sweep_month: String(sweep.month),
    swept_at: sweep.sweptAt || new Date().toISOString(),
    total_swept: Number(sweep.totalSwept || 0),
    breakdown: Array.isArray(sweep.breakdown) ? sweep.breakdown : [],
    destination_account_id: destinationCloudId,
  };
  if (isUuid(sweep?.id)) row.id = String(sweep.id);
  const { data, error } = await supabase!
    .from("savings_sweeps")
    .upsert(row, { onConflict: "user_id,sweep_month" })
    .select("id")
    .single();
  if (error) throw error;
  const localId = String(sweep?.id || "");
  const cloudId = String(data.id);
  rememberCloudEntityId("savings_sweep", localId, cloudId);
  return { localId, cloudId };
}

export async function saveDocument(doc: any) {
  const uid = await userId();
  if (!uid) return;
  const row: any = {
    user_id: uid,
    title: String(doc.name || "Document"),
    category: String(doc.category || "General"),
    mime_type: doc.mimeType ?? null,
    storage_path: doc.uri ?? null,
    file_size: doc.size ?? null,
  };
  if (isUuid(doc?.id)) row.id = String(doc.id);
  const { data, error } = await supabase!.from("documents").upsert(row).select("id").single();
  if (error) throw error;
  const localId = String(doc?.id || "");
  const cloudId = String(data.id);
  rememberCloudEntityId("document", localId, cloudId);
  return { localId, cloudId };
}

export async function deleteDocument(id: string) {
  const uid = await userId();
  if (!uid) return;
  const cloudId = await resolveCloudEntityId("document", id);
  const { error } = await supabase!.from("documents").delete().eq("id", cloudId).eq("user_id", uid);
  if (error) throw error;
}

export async function saveUserPreferences(prefs: {
  themeMode?: string;
  hideBalances?: boolean;
  notificationPrefs?: Record<string, any>;
}) {
  const uid = await userId();
  if (!uid) return;
  const row: Record<string, any> = { user_id: uid };
  if (prefs.themeMode !== undefined) row.theme_mode = prefs.themeMode;
  if (prefs.hideBalances !== undefined) row.hide_balances = Boolean(prefs.hideBalances);
  if (prefs.notificationPrefs !== undefined) row.notification_prefs = prefs.notificationPrefs;
  const { error } = await supabase!.from("user_preferences").upsert(row);
  if (error) throw error;
}

export async function pullAll(uid?:string){

  logger.info("FINANCE PULLALL ENTERED");

  let resolvedUid: string | null =
    uid ?? null;

  if(!resolvedUid){

    logger.info("FINANCE PULLALL UID NOT PROVIDED — FALLING BACK TO AUTH");

    resolvedUid = await userId();
  }

  logger.info("FINANCE PULLALL AFTER USER ID");

  if(!resolvedUid){

    logger.info("FINANCE PULLALL NO USER ID");

    return null;
  }

  const coreTables=[
    "accounts",
    "transactions",
    "assets",
    "liabilities",
    "goals",
    "budgets",
    "holdings",
    "recurring_rules"
  ] as const;

  const optionalV2Tables=[
    "investment_transactions",
    "fixed_deposits",
    "savings_sweeps",
    "documents",
    "user_preferences"
  ] as const;

  const out:any={};

  for(const table of coreTables){

    const startedAt=Date.now();

    logger.info("FINANCE PULLALL BEFORE TABLE QUERY");

    try{

      logger.info("FINANCE PULLALL TABLE QUERY BEFORE INVOCATION");

      let tablePromise;

      try{

        tablePromise =
          supabase!
            .from(table)
            .select("*")
            .eq("user_id",resolvedUid);

        logger.info("FINANCE PULLALL TABLE QUERY PROMISE CREATED");

      }catch(error){

        logger.error("FINANCE PULLALL TABLE QUERY INVOCATION THREW");

        throw error;
      }

      const tableTimeout =
        new Promise<never>((_,reject)=>{

          setTimeout(()=>{

            reject(
              new Error(
                "FINANCE TABLE QUERY TIMEOUT AFTER 10000MS: " +
                table
              )
            );

          },10000);

        });

      let tableResult;

      try{

        tableResult =
          await Promise.race([
            tablePromise,
            tableTimeout
          ]);

      }catch(error){

        logger.error("FINANCE PULLALL TABLE QUERY FAILED");

        throw error;
      }

      const {
        data,
        error
      } = tableResult;

      logger.info("FINANCE PULLALL AFTER TABLE QUERY");

      if(error){

        logger.error("FINANCE PULLALL TABLE QUERY RETURNED ERROR");

        throw error;
      }

      out[table]=data??[];

    }catch(error){

      logger.error("FINANCE PULLALL TABLE QUERY THREW");

      throw error;
    }
  }

  for(const table of optionalV2Tables){
    try{
      const {data,error}=await supabase!
        .from(table)
        .select("*")
        .eq("user_id",resolvedUid);
      if(error){
        const msg=String(error.message||"");
        if(msg.includes("does not exist")||msg.includes("schema cache")){
          out[table]=[];
          continue;
        }
        throw error;
      }
      out[table]=data??[];
    }catch(error:any){
      const msg=String(error?.message||"");
      if(msg.includes("does not exist")||msg.includes("schema cache")){
        out[table]=[];
      }else{
        logger.warn(`Optional table pull failed (${table})`);
        out[table]=[];
      }
    }
  }

  logger.info("FINANCE PULLALL ALL TABLES COMPLETE");

  return {
    accounts:out.accounts,
    transactions:out.transactions,
    assets:out.assets,
    liabilities:out.liabilities,
    goals:out.goals,
    budgets:out.budgets,
    holdings:out.holdings,
    recurring:out.recurring_rules,
    investmentTransactions:out.investment_transactions||[],
    fixedDeposits:out.fixed_deposits||[],
    savingsSweeps:out.savings_sweeps||[],
    documents:out.documents||[],
    userPreferences:out.user_preferences?.[0]||null
  };
}

export async function replaceCloudSnapshot(payload:any){
  const uid=await userId();

  if(!uid)return;

  const isUuid=(value:any)=>{
    return typeof value==="string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  };

  /*
   * Local Finance OS can contain demo IDs such as a1/t1.
   * Supabase uses UUID primary keys, so demo IDs must never
   * be sent directly to UUID columns.
   *
   * Existing UUID records keep their IDs.
   * Non-UUID local records receive fresh database-generated IDs.
   */

  const accountIdMap=new Map<string,string>();

  const existingAccounts=await supabase!
    .from("accounts")
    .select("id,name")
    .eq("user_id",uid);

  if(existingAccounts.error)throw existingAccounts.error;

  const existingByName=new Map<string,string>();

  for(const row of existingAccounts.data||[]){
    if(row.name){
      existingByName.set(
        String(row.name).trim().toLowerCase(),
        String(row.id)
      );
    }
  }

  /*
   * Build a deterministic local-account -> Supabase-account map.
   *
   * UUID local IDs are already valid Supabase IDs.
   * Legacy IDs such as a1 are resolved by account name.
   */
  const accountRows=(payload.accounts||[]).map((a:any)=>{
    const oldId=String(a.id||"");
    const nameKey=String(a.name||"Account").trim().toLowerCase();

    let cloudId:string|undefined;

    if(isUuid(oldId)){
      cloudId=oldId;
    }else{
      cloudId=existingByName.get(nameKey);
    }

    const row:any={
      user_id:uid,
      name:a.name||"Account",
      institution:a.institution||"",
      type:a.type||"bank",
      balance:Number(a.balance||0),
      currency:a.currency||"INR",
      connected:!!a.connected,
      last_synced_at:a.lastSyncedAt||null
    };

    if(cloudId){
      row.id=cloudId;
      accountIdMap.set(oldId,cloudId);
    }

    return row;
  });

  if(accountRows.length){

    const {data,error}=await supabase!
      .from("accounts")
      .upsert(accountRows)
      .select("id,name");

    if(error)throw error;

    /*
     * Resolve any newly generated IDs back to the original
     * local account IDs using the account row position/name.
     */
    for(const localAccount of payload.accounts||[]){

      const oldId=String(localAccount.id||"");

      if(accountIdMap.has(oldId))continue;

      const nameKey=
        String(localAccount.name||"Account")
          .trim()
          .toLowerCase();

      const cloudAccount=(data||[]).find(
        (x:any)=>
          String(x.name||"")
            .trim()
            .toLowerCase()===nameKey
      );

      if(cloudAccount){
        accountIdMap.set(
          oldId,
          String(cloudAccount.id)
        );
      }
    }
  }

  const transactions=(payload.transactions||[])
    .map((t:any)=>{

      const localAccountId=
        String(t.accountId||"");

      const localDestinationId=
        String(t.destinationAccountId||"");

      const accountId=
        localAccountId
          ? accountIdMap.get(localAccountId)
          : undefined;

      const destinationId=
        localDestinationId
          ? accountIdMap.get(localDestinationId)
          : undefined;

      /*
       * Never silently create an orphan transaction.
       */
      if(localAccountId && !accountId){

        throw new Error(
          `Unable to map transaction account ${localAccountId} for transaction ${t.id}`
        );
      }

      if(localDestinationId && !destinationId){

        throw new Error(
          `Unable to map destination account ${localDestinationId} for transaction ${t.id}`
        );
      }

      const row:any={
        user_id:uid,
        amount:Number(t.amount||0),
        type:t.type||"expense",
        category:t.category||null,
        subcategory:t.subcategory||null,
        merchant:t.merchant||null,
        description:t.note||null,
        note:t.note||null,
        receipt_uri:t.receiptUri||null,
        currency:t.currency||"INR",
        tags:Array.isArray(t.tags)?t.tags:[],
        payment_method:t.paymentMethod||null,
        transaction_date:t.date,
        source:t.source||"manual",
        external_id:t.externalId||null
      };

      if(accountId){
        row.account_id=accountId;
      }

      if(destinationId){
        row.destination_account_id=destinationId;
      }

      if(isUuid(t.id)){
        row.id=t.id;
      }

      return row;
    });

  if(transactions.length){

    const {error}=await supabase!
      .from("transactions")
      .upsert(transactions);

    if(error)throw error;
  }

  const simpleRows=[
    ["assets",payload.assets||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      name:x.name||"Asset",
      type:x.type||"other",
      purchase_value:Number(x.purchaseValue||0),
      current_value:Number(x.currentValue||0),
      purchase_date:normalizeDate(x.purchaseDate)
    })],

    ["liabilities",payload.liabilities||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      name:x.name||"Liability",
      original_amount:Number(x.originalAmount||0),
      outstanding_amount:Number(x.outstandingAmount||0)
    })],

    ["goals",payload.goals||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      name:x.name||"Goal",
      target:Number(x.target||0),
      current:Number(x.current||0),
      deadline:x.deadline||null
    })],

    ["budgets",payload.budgets||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      category:x.category||"Other",
      monthly_limit:Number(x.monthlyLimit||0),
      rollover:!!x.rollover,
      unused_action:x.unusedAction??(x.rollover?"carry_over":"none")
    })],

    ["holdings",payload.holdings||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      symbol:x.symbol||"",
      name:x.name||"Holding",
      quantity:Number(x.quantity||0),
      average_cost:Number(x.averageCost||0),
      current_price:Number(x.currentPrice||0),
      asset_class:x.assetClass||"other",
      currency:x.currency||"INR"
    })],

    ["recurring_rules",payload.recurring||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      name:x.name||"Recurring",
      account_id:accountIdMap.get(String(x.accountId||""))||null,
      amount:Number(x.amount||0),
      type:x.type||"expense",
      category:x.category||"Other",
      merchant:x.merchant||null,
      frequency:x.frequency||"monthly",
      next_run:x.nextRun||new Date().toISOString(),
      active:x.active!==false
    })],

    ["fixed_deposits",payload.fixedDeposits||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      bank_name:x.bankName||"Bank",
      account_number_last4:x.accountNumber||null,
      deposit_amount:Number(x.depositAmount||0),
      interest_rate:Number(x.interestRate||0),
      compounding_frequency:x.compoundingFrequency||"quarterly",
      start_date:normalizeDate(x.startDate)||new Date().toISOString().slice(0,10),
      tenure_months:Number(x.tenureMonths||12),
      maturity_date:normalizeDate(x.maturityDate)||new Date().toISOString().slice(0,10),
      maturity_amount:Number(x.maturityAmount||0),
      periodic_payout_amount:x.periodicPayoutAmount??null,
      auto_renewal:!!x.autoRenewal,
      payout_option:x.payoutOption||"cumulative",
      tax_saver_80c:!!x.taxSaver80C,
      notes:x.notes||null
    })],

    ["documents",payload.documents||[],(x:any)=>({
      user_id:uid,
      ...(isUuid(x.id)?{id:x.id}:{}),
      title:x.name||"Document",
      category:x.category||"General",
      mime_type:x.mimeType||null,
      storage_path:x.uri||null,
      file_size:x.size??null
    })]
  ] as any[];

  for(const [table,items,mapper] of simpleRows){
    if(!items.length)continue;

    const rows=items.map(mapper);

    const {error}=await supabase!
      .from(table)
      .upsert(rows);

    if(error){
      const msg=String(error.message||"");
      if((table==="fixed_deposits"||table==="documents")&&(msg.includes("does not exist")||msg.includes("schema cache"))){
        continue;
      }
      throw error;
    }
  }
}

export async function purgeCloudUserData(uid?: string) {
  if (!supabase) return;
  const resolvedUid = uid || (await userId());
  if (!resolvedUid) return;

  const tables = [
    "audit_logs",
    "ai_analyses",
    "listening_schedules",
    "reconciliation_links",
    "sms_sync_logs",
    "sms_sender_rules",
    "user_preferences",
    "documents",
    "custom_categories",
    "savings_sweeps",
    "fixed_deposits",
    "investment_transactions",
    "transactions",
    "recurring_rules",
    "holdings",
    "accounts",
    "assets",
    "liabilities",
    "goals",
    "budgets",
    "net_worth_snapshots",
    "financial_connections",
  ];

  const failedTables: string[] = [];
  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).delete().eq("user_id", resolvedUid);
      if (error) {
        const msg = String(error.message || "");
        if (!msg.includes("does not exist") && !msg.includes("schema cache")) {
          failedTables.push(`${table}: ${msg}`);
        }
      }
    } catch (e: any) {
      failedTables.push(`${table}: ${e?.message || "delete failed"}`);
    }
  }

  if (failedTables.length > 0) {
    logger.error("Cloud user data purge had errors");
    throw new Error(`Could not purge cloud tables: ${failedTables.join("; ")}`);
  }
}

