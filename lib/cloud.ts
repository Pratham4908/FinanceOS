import { logger } from "./logger";
import { getPrivateStorageKey } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import { supabase } from "./supabase";

async function withTimeout<T>(promise: PromiseLike<T>, ms: number, errorMessage: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let verifiedUidCache: { uid: string | null; checkedAt: number } | null = null;
const USER_VERIFY_CACHE_TTL_MS = 120_000;

async function userId(){

  logger.info("FINANCE CLOUD USERID ENTERED");

  if(!supabase){

    logger.info("FINANCE CLOUD USERID NO SUPABASE");

    return null;
  }

  logger.info("FINANCE CLOUD USERID BEFORE GET SESSION");

  let sessionResult;
  try{

    const sessionPromise =
      supabase.auth.getSession();

    logger.info("FINANCE CLOUD GET SESSION PROMISE CREATED");

    sessionResult = await withTimeout(
      sessionPromise,
      10000,
      "FINANCE GET SESSION TIMEOUT AFTER 10000MS"
    );

    logger.info("FINANCE CLOUD USERID AFTER GET SESSION");

  }catch(error){

    logger.error("FINANCE CLOUD USERID GET SESSION FAILED");

    throw error;
  }

  const sessionUid = sessionResult?.data?.session?.user?.id ?? null;
  if (!sessionUid) {
    verifiedUidCache = null;
    return null;
  }

  const expiresAtMs = sessionResult?.data?.session?.expires_at
    ? sessionResult.data.session.expires_at * 1000
    : 0;
  const sessionStillValid = !expiresAtMs || expiresAtMs - Date.now() > 15_000;
  if (
    sessionStillValid &&
    verifiedUidCache &&
    verifiedUidCache.uid === sessionUid &&
    Date.now() - verifiedUidCache.checkedAt < USER_VERIFY_CACHE_TTL_MS
  ) {
    logger.info("FINANCE CLOUD USERID RETURNED");
    return sessionUid;
  }

  logger.info("FINANCE CLOUD USERID BEFORE GET USER");

  let result;

  try{

    const userPromise =
      supabase.auth.getUser();

    logger.info("FINANCE CLOUD GET USER PROMISE CREATED");

    result = await withTimeout(
      userPromise,
      10000,
      "FINANCE GET USER TIMEOUT AFTER 10000MS"
    );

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

  verifiedUidCache = uid ? { uid, checkedAt: Date.now() } : null;

  logger.info("FINANCE CLOUD USERID RETURNED");

  return uid;
}

const cloudAccountIds=new Map<string,string>();
const cloudEntityIds=new Map<string,string>();

const CLOUD_ENTITY_IDS_STORAGE_KEY =
  "finance-os-cloud-entity-ids";

let cloudEntityIdsHydrated=false;
let pendingHydrationPromise:Promise<void>|null=null;
let persistChain:Promise<void>=Promise.resolve();
let cloudUserScope:string|null=null;

export function setCloudUserScope(userId:string|null){
  if(cloudUserScope===userId && userId!==null)return;

  verifiedUidCache=null;
  cloudUserScope=userId;
  cloudAccountIds.clear();
  cloudEntityIds.clear();
  cloudEntityIdsHydrated=false;
  pendingHydrationPromise=null;
}

export async function clearCloudEntityMappings(){
  try{
    await persistChain;
  }catch{
    // Ignore stale persist chain failure before clearing mappings
  }
  verifiedUidCache=null;
  cloudAccountIds.clear();
  cloudEntityIds.clear();
  cloudEntityIdsHydrated=false;
  pendingHydrationPromise=null;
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
  cloudEntityIds.set(
    `account:${localId}`,
    cloudId
  );

  void persistCloudEntityIds();
}

export async function hydrateCloudEntityIds(){
  if(cloudEntityIdsHydrated)return;
  if(pendingHydrationPromise)return pendingHydrationPromise;

  const scope=cloudUserScope;
  const storageKey=getPrivateStorageKey(
    CLOUD_ENTITY_IDS_STORAGE_KEY,
    scope
  );

  pendingHydrationPromise=(async()=>{
    try{
      const {data:parsed}=await readSecureLedger<Record<string,string>>(
        storageKey
      );

      if(cloudUserScope!==scope)return;

      if(parsed && typeof parsed==="object"){
        for(const [key,value] of Object.entries(parsed)){
          if(
            typeof key==="string" &&
            typeof value==="string" &&
            isUuid(value)
          ){
            cloudEntityIds.set(key,value);
            if(key.startsWith("account:")){
              cloudAccountIds.set(key.slice("account:".length),value);
            }
          }
        }
      }

      cloudEntityIdsHydrated=true;
      logger.info("CLOUD ENTITY ID MAP HYDRATED");
    }catch(_error){
      logger.warn("CLOUD ENTITY ID MAP HYDRATION FAILED");
      cloudEntityIdsHydrated=true;
    }finally{
      pendingHydrationPromise=null;
    }
  })();

  return pendingHydrationPromise;
}

async function persistCloudEntityIds(){
  const run=async()=>{
    if(!cloudEntityIdsHydrated){
      await hydrateCloudEntityIds();
    }
    const storageKey=getPrivateStorageKey(
      CLOUD_ENTITY_IDS_STORAGE_KEY,
      cloudUserScope
    );
    try{
      const object=Object.fromEntries(
        cloudEntityIds.entries()
      );
      await writeSecureLedger(storageKey,object);
    }catch(_error){
      logger.warn("CLOUD ENTITY ID MAP PERSIST FAILED");
    }
  };
  persistChain=persistChain.then(run,run);
  return persistChain;
}

async function softDeleteCloudRow(table:string,id:string,uid:string){
  const {error:softError}=await supabase!
    .from(table)
    .update({
      is_deleted:true,
      deleted_at:new Date().toISOString(),
    })
    .eq("id",id)
    .eq("user_id",uid);

  if(!softError)return;

  const msg=String(softError.message||"");
  if(msg.includes("is_deleted")||msg.includes("schema cache")||msg.includes("column")){
    const {error:hardError}=await supabase!
      .from(table)
      .delete()
      .eq("id",id)
      .eq("user_id",uid);
    if(hardError)throw hardError;
    return;
  }

  throw softError;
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

async function existingCloudId(entity: string, id: unknown): Promise<string | null> {
  if (!id) return null;
  try { return await resolveCloudEntityId(entity, String(id)); }
  catch { return null; }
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

  const accountName=String(account?.name||"Account").trim();
  const accountType=String(account?.type||"bank").trim().toLowerCase();
  const accountInstitution=String(account?.institution||"").trim().toLowerCase();
  const accountNumberLast4=account?.accountNumber?String(account.accountNumber).trim():null;

  if(isUuid(account?.id)){
    cloudId=String(account.id);
  }else{
    const cachedId=
      cloudAccountIds.get(String(account?.id||"")) ||
      cloudEntityIds.get(`account:${String(account?.id||"")}`);
    if(isUuid(cachedId)){
      cloudId=cachedId;
    }else{
      const existing=await supabase!
        .from("accounts")
        .select("*")
        .eq("user_id",uid)
        .eq("name",accountName);

      if(existing.error)throw existing.error;

      const candidates=(existing.data||[]).filter((row:any)=>!row?.is_deleted);
      const exactMatch=candidates.find((row:any)=>
        String(row.type||"bank").trim().toLowerCase()===accountType &&
        String(row.institution||"").trim().toLowerCase()===accountInstitution &&
        (!accountNumberLast4 || !row.account_number_last4 || String(row.account_number_last4).trim()===accountNumberLast4)
      );
      const typeMatch=candidates.filter((row:any)=>
        String(row.type||"bank").trim().toLowerCase()===accountType
      );
      cloudId=exactMatch?.id || (typeMatch.length===1 ? typeMatch[0].id : candidates.length===1 ? candidates[0].id : undefined);
    }
  }

  const row:any={
    user_id:uid,
    name:accountName||"Account",
    institution:account?.institution||"",
    account_number_last4:accountNumberLast4,
    type:account?.type||"bank",
    balance:Number(account?.balance||0),
    currency:account?.currency||"INR",
    connected:!!account?.connected,
    archived:!!account?.archived,
    last_synced_at:account?.lastSyncedAt||null,
    is_deleted:false,
    deleted_at:null,
  };

  if(typeof account?.clientVersion==="number" && account.clientVersion>0){
    row.client_version=Math.floor(account.clientVersion);
  }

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
    const storeState = useFinanceStore.getState();
    const localAccount =
      storeState.accounts.find(a => a.id === localId) ||
      storeState.archivedAccounts?.find(a => a.id === localId);
    if (localAccount) {
      const saved = await saveAccount(localAccount);
      if (saved?.cloudId) {
        cloudAccountIds.set(localId, saved.cloudId);
        return saved.cloudId;
      }
    }
  } catch (_err) {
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


export async function deleteAccount(id:string, hint?:{name?:string;type?:string;institution?:string}){
  const uid=await userId();

  if(!uid)return;

  if(!cloudEntityIdsHydrated){
    await hydrateCloudEntityIds();
  }

  let resolvedCloudId:string|undefined=isUuid(id) ? id : undefined;
  if(!resolvedCloudId){
    const mapped=cloudAccountIds.get(id) || cloudEntityIds.get(`account:${id}`);
    if(isUuid(mapped)){
      resolvedCloudId=mapped;
    }else if(hint?.name){
      const lookup=await supabase!
        .from("accounts")
        .select("id,name,type,institution")
        .eq("user_id",uid)
        .eq("name",String(hint.name).trim());
      if(!lookup.error && Array.isArray(lookup.data)){
        const matches=lookup.data.filter((row:any)=>
          (!hint.type || String(row.type||"").toLowerCase()===String(hint.type).toLowerCase()) &&
          (!hint.institution || String(row.institution||"").toLowerCase()===String(hint.institution).toLowerCase())
        );
        if(matches.length===1){
          resolvedCloudId=String(matches[0].id);
        }
      }
    }
  }

  if(!resolvedCloudId){
    logger.info("SKIP CLOUD ACCOUNT DELETE — NO CLOUD UUID MAPPED");
    return;
  }

  logger.info("DELETE ACCOUNT CLOUD REQUEST");

  await softDeleteCloudRow("accounts",resolvedCloudId,uid);
  cloudAccountIds.delete(id);
  cloudEntityIds.delete(`account:${id}`);
  void persistCloudEntityIds();

  logger.info("DELETE ACCOUNT CLOUD RESULT");
}

export async function saveBudget(budget:any){
  const uid=await userId();

  if(!uid)return;

  const rollover = Boolean(budget.rollover);
  const categoryName = String(budget.category || "Other").trim() || "Other";
  const row:any={
    user_id:uid,
    category:categoryName,
    monthly_limit:budget.monthlyLimit,
    rollover,
    unused_action:budget.unusedAction ?? (rollover ? "carry_over" : "transfer_to_savings"),
    is_deleted:false,
    deleted_at:null,
  };

  if(budget?.createdAt){
    row.created_at=budget.createdAt;
  }

  if(isUuid(budget?.id)){
    row.id=String(budget.id);
  }else{
    if(!cloudEntityIdsHydrated)await hydrateCloudEntityIds();
    const mapped=cloudEntityIds.get(`budget:${String(budget?.id||"")}`);
    if(isUuid(mapped)){
      row.id=mapped;
    }else{
      const existing=await supabase!
        .from("budgets")
        .select("id,category,is_deleted")
        .eq("user_id",uid);
      if(!existing.error && Array.isArray(existing.data)){
        const match=existing.data.find(
          (b:any)=>!b.is_deleted && String(b.category||"").trim().toLowerCase()===categoryName.toLowerCase()
        );
        if(match?.id)row.id=String(match.id);
      }
    }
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

  await softDeleteCloudRow("budgets",cloudId,uid);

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

  const mappedId = await existingCloudId("liability", liability?.id);
  if (mappedId) row.id = mappedId;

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

  await softDeleteCloudRow("liabilities",cloudId,uid);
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

  const mappedId = await existingCloudId("asset", asset?.id);
  if (mappedId) row.id = mappedId;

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

  await softDeleteCloudRow("assets",cloudId,uid);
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

  const mappedId = await existingCloudId("holding", holding?.id);
  if (mappedId) row.id = mappedId;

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

  await softDeleteCloudRow("holdings",cloudId,uid);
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

  const mappedId = await existingCloudId("investment_transaction", t?.id);
  if (mappedId) row.id = mappedId;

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

  await softDeleteCloudRow("investment_transactions",cloudId,uid);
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
    active:rule.active,
    ...(rule.anchorDay!==undefined&&rule.anchorDay!==null?{anchor_day:Number(rule.anchorDay)}:{})
  };

  const mappedId = await existingCloudId("recurring", rule?.id);
  if (mappedId) row.id = mappedId;

  let res=await supabase!
    .from("recurring_rules")
    .upsert(row)
    .select("id")
    .single();

  if(res.error && String(res.error.message||"").includes("anchor_day")){
    const {anchor_day:_ignored,...legacyRow}=row;
    res=await supabase!
      .from("recurring_rules")
      .upsert(legacyRow)
      .select("id")
      .single();
  }

  const {data,error}=res;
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

  await softDeleteCloudRow("recurring_rules",cloudId,uid);
}

export async function saveGoal(goal:any){
  const uid=await userId();

  if(!uid)return;

  const row:any={
    user_id:uid,
    name:goal.name,
    target:goal.target,
    current:goal.current,
    deadline:normalizeDate(goal.deadline)
  };

  const mappedId = await existingCloudId("goal", goal?.id);
  if (mappedId) row.id = mappedId;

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

  await softDeleteCloudRow("goals",cloudId,uid);
}

export async function saveTransaction(t:any){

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

  const transactionCloudId = isUuid(t.id)
    ? String(t.id)
    : await resolveCloudEntityId("transaction", String(t.id || "")).catch(() => null);
  if (transactionCloudId && isUuid(transactionCloudId)) row.id = transactionCloudId;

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

  await softDeleteCloudRow("transactions",cloudId,uid);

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
  const mappedId = await existingCloudId("fixed_deposit", fd?.id);
  if (mappedId) row.id = mappedId;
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
  await softDeleteCloudRow("fixed_deposits", cloudId, uid);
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
    is_deleted: false,
    deleted_at: null,
  };
  const mappedId = await existingCloudId("savings_sweep", sweep?.id);
  if (mappedId) row.id = mappedId;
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

export async function deleteSavingsSweep(id: string, sweepMonth?: string) {
  const uid = await userId();
  if (!uid) return;

  if (!cloudEntityIdsHydrated) {
    await hydrateCloudEntityIds();
  }

  const resolved = isUuid(id) ? id : cloudEntityIds.get(`savings_sweep:${id}`);
  if (resolved) {
    await softDeleteCloudRow("savings_sweeps", resolved, uid);
    cloudEntityIds.delete(`savings_sweep:${id}`);
    void persistCloudEntityIds();
    return;
  }

  if (sweepMonth) {
    const { data, error } = await supabase!
      .from("savings_sweeps")
      .select("id")
      .eq("user_id", uid)
      .eq("sweep_month", sweepMonth)
      .limit(1);
    if (!error && data?.[0]?.id) {
      await softDeleteCloudRow("savings_sweeps", String(data[0].id), uid);
    }
  }
}

export async function saveDocument(doc: any) {
  const uid = await userId();
  if (!uid) return;
  const row: any = {
    user_id: uid,
    title: String(doc.name || "Document"),
    file_name: doc.fileName ?? doc.name ?? null,
    category: String(doc.category || "General"),
    mime_type: doc.mimeType ?? null,
    storage_path: doc.fileUri ?? doc.uri ?? null,
    file_size: doc.size ?? null,
    amount: doc.amount ?? null,
    document_date: normalizeDate(doc.documentDate),
    notes: doc.notes ?? null,
  };
  const mappedId = await existingCloudId("document", doc?.id);
  if (mappedId) row.id = mappedId;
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
  await softDeleteCloudRow("documents", cloudId, uid);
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
  const PAGE_SIZE=1000;

  async function selectAllForUser(table:string){
    const firstQuery:any=supabase!
      .from(table)
      .select("*")
      .eq("user_id",resolvedUid);

    if(typeof firstQuery?.range!=="function"){
      const res=await withTimeout<any>(
        firstQuery,
        10000,
        `FINANCE TABLE QUERY TIMEOUT AFTER 10000MS: ${table}`
      );
      return res;
    }

    const rows:any[]=[];
    let offset=0;
    while(true){
      let pagedQuery:any=supabase!
        .from(table)
        .select("*")
        .eq("user_id",resolvedUid);

      if(typeof pagedQuery?.order==="function"){
        pagedQuery=pagedQuery.order("id",{ascending:true});
      }
      pagedQuery=pagedQuery.range(offset,offset+PAGE_SIZE-1);

      const res=await withTimeout<any>(
        pagedQuery,
        10000,
        `FINANCE TABLE QUERY TIMEOUT AFTER 10000MS: ${table}`
      );
      if(res.error)return res;
      const batch=Array.isArray(res.data)?res.data:[];
      rows.push(...batch);
      if(batch.length<PAGE_SIZE)break;
      offset+=PAGE_SIZE;
    }
    return {data:rows,error:null};
  }

  await Promise.all([
    ...coreTables.map(async(table)=>{
      logger.info("FINANCE PULLALL BEFORE TABLE QUERY");
      try{
        logger.info("FINANCE PULLALL TABLE QUERY BEFORE INVOCATION");
        const tableResult=await selectAllForUser(table);
        const {data,error}=tableResult;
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
    }),
    ...optionalV2Tables.map(async(table)=>{
      try{
        const {data,error}=await selectAllForUser(table);
        if(error){
          const msg=String(error.message||"");
          if(msg.includes("does not exist")||msg.includes("schema cache")){
            out[table]=[];
            return;
          }
          throw error;
        }
        out[table]=data??[];
      }catch(error:any){
        const msg=String(error?.message||"");
        if(msg.includes("does not exist")||msg.includes("schema cache")){
          out[table]=[];
        }else{
          logger.error(`Optional table pull failed (${table})`);
          throw error;
        }
      }
    }),
  ]);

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

  if(!uid)throw new Error("Sign in before uploading the backup.");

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

  await hydrateCloudEntityIds();

  const resolveMappedUuid = (entity: string, rawId: any): string | undefined => {
    if (isUuid(rawId)) return String(rawId);
    const localKey = String(rawId || "");
    if (!localKey) return undefined;
    const mapped = cloudEntityIds.get(`${entity}:${localKey}`);
    return isUuid(mapped) ? mapped : undefined;
  };

  const allLocalAccounts = [
    ...(payload.accounts || []),
    ...(payload.archivedAccounts || []),
  ];

  const accountIdMap=new Map<string,string>();

  const existingAccounts=await supabase!
    .from("accounts")
    .select("*")
    .eq("user_id",uid);

  if(existingAccounts.error)throw existingAccounts.error;

  const existingByStrongKey=new Map<string,string>();
  const existingByWeakKey=new Map<string,string|null>();
  const existingByUniqueName=new Map<string,string|null>();

  const accStrong=(name:string,type:string,inst:string)=>
    `${name.trim().toLowerCase()}|${type.trim().toLowerCase()}|${inst.trim().toLowerCase()}`;
  const accWeak=(name:string,type:string)=>
    `${name.trim().toLowerCase()}|${type.trim().toLowerCase()}`;

  for(const row of existingAccounts.data||[]){
    if(!row?.name||row?.is_deleted)continue;
    const idStr=String(row.id);
    const nameStr=String(row.name);
    const typeStr=String(row.type||"bank");
    const instStr=String(row.institution||"");

    const sk=accStrong(nameStr,typeStr,instStr);
    if(!existingByStrongKey.has(sk))existingByStrongKey.set(sk,idStr);

    const wk=accWeak(nameStr,typeStr);
    existingByWeakKey.set(wk,existingByWeakKey.has(wk)?null:idStr);

    const nk=nameStr.trim().toLowerCase();
    existingByUniqueName.set(nk,existingByUniqueName.has(nk)?null:idStr);
  }

  const seenAccountIds=new Set<string>();
  const accountRows:any[]=[];
  for(const a of allLocalAccounts){
    const oldId=String(a.id||"");
    const nameVal=String(a.name||"Account");
    const typeVal=String(a.type||"bank");
    const instVal=String(a.institution||"");
    const nameKey=nameVal.trim().toLowerCase();

    let cloudId:string|undefined;

    if(isUuid(oldId)){
      cloudId=oldId;
    }else{
      cloudId=
        resolveMappedUuid("account",oldId) ||
        existingByStrongKey.get(accStrong(nameVal,typeVal,instVal)) ||
        existingByWeakKey.get(accWeak(nameVal,typeVal)) ||
        existingByUniqueName.get(nameKey) ||
        undefined;
    }

    const row:any={
      user_id:uid,
      name:nameVal,
      institution:instVal,
      account_number_last4:a.accountNumber||null,
      type:typeVal,
      balance:Number(a.balance||0),
      currency:a.currency||"INR",
      connected:!!a.connected,
      archived:!!a.archived,
      last_synced_at:a.lastSyncedAt||null,
      is_deleted:false,
      deleted_at:null,
    };

    if(cloudId){
      if(seenAccountIds.has(cloudId)){
        accountIdMap.set(oldId,cloudId);
        continue;
      }
      seenAccountIds.add(cloudId);
      row.id=cloudId;
      accountIdMap.set(oldId,cloudId);
    }

    accountRows.push(row);
  }

  if(accountRows.length){

    const {data,error}=await supabase!
      .from("accounts")
      .upsert(accountRows)
      .select("id,name,type,institution");

    if(error)throw error;

    for(const localAccount of allLocalAccounts){

      const oldId=String(localAccount.id||"");

      if(accountIdMap.has(oldId))continue;

      const sk=accStrong(
        String(localAccount.name||"Account"),
        String(localAccount.type||"bank"),
        String(localAccount.institution||"")
      );
      const cloudAccount=
        (data||[]).find((x:any)=>accStrong(String(x.name||""),String(x.type||"bank"),String(x.institution||""))===sk) ||
        (data||[]).find((x:any)=>String(x.name||"").trim().toLowerCase()===String(localAccount.name||"").trim().toLowerCase());

      if(cloudAccount){
        const resolved=String(cloudAccount.id);
        accountIdMap.set(oldId,resolved);
        rememberCloudAccountId(oldId,resolved);
      }
    }
  }

  const holdingIdMap=new Map<string,string>();

  const existingHoldings=await supabase!
    .from("holdings")
    .select("id,symbol,is_deleted")
    .eq("user_id",uid);

  const existingBySymbol=new Map<string,string>();
  if(!existingHoldings.error){
    for(const row of existingHoldings.data||[]){
      if(row.symbol&&!row.is_deleted){
        existingBySymbol.set(String(row.symbol).trim().toUpperCase(),String(row.id));
      }
    }
    for(const h of payload.holdings||[]){
      const oldId=String(h.id||"");
      const sym=String(h.symbol||"").trim().toUpperCase();
      const resolved=
        resolveMappedUuid("holding",oldId) ||
        (sym ? existingBySymbol.get(sym) : undefined);
      if(oldId && resolved){
        holdingIdMap.set(oldId,resolved);
      }
    }
  }

  if((payload.holdings||[]).length){
    const holdingRows=(payload.holdings||[]).map((x:any)=>{
      const id=resolveMappedUuid("holding",x.id)||holdingIdMap.get(String(x.id||""));
      return {
        user_id:uid,
        ...(id?{id}:{}),
        symbol:x.symbol||"",
        name:x.name||"Holding",
        quantity:Number(x.quantity||0),
        average_cost:Number(x.averageCost||0),
        current_price:Number(x.currentPrice||0),
        asset_class:x.assetClass||"other",
        currency:x.currency||"INR",
        is_deleted:false,
        deleted_at:null,
      };
    });
    const {data:upsertedHoldings,error:hErr}=await supabase!
      .from("holdings")
      .upsert(holdingRows)
      .select("id,symbol,name");
    if(hErr)throw hErr;

    for(const h of payload.holdings||[]){
      const oldId=String(h.id||"");
      if(!oldId)continue;
      if(isUuid(oldId)){
        holdingIdMap.set(oldId,oldId);
        continue;
      }
      if(holdingIdMap.has(oldId))continue;
      const sym=String(h.symbol||"").trim().toUpperCase();
      const matched=(upsertedHoldings||[]).find((row:any)=>
        sym
          ? String(row.symbol||"").trim().toUpperCase()===sym
          : String(row.name||"").trim().toLowerCase()===String(h.name||"").trim().toLowerCase()
      );
      if(matched?.id){
        const resolvedId=String(matched.id);
        holdingIdMap.set(oldId,resolvedId);
        rememberCloudEntityId("holding",oldId,resolvedId);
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

      const cloudTxId=resolveMappedUuid("transaction",t.id);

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

      if(cloudTxId){
        row.id=cloudTxId;
      }

      return row;
    });

  if(transactions.length){

    const {error}=await supabase!
      .from("transactions")
      .upsert(transactions);

    if(error)throw error;
  }

  const existingBudgetsRes=await supabase!
    .from("budgets")
    .select("id,category,is_deleted")
    .eq("user_id",uid);
  const existingBudgetsByCat=new Map<string,string>();
  if(!existingBudgetsRes.error&&Array.isArray(existingBudgetsRes.data)){
    for(const b of existingBudgetsRes.data){
      if(!b.is_deleted&&b.category){
        existingBudgetsByCat.set(String(b.category).trim().toLowerCase(),String(b.id));
      }
    }
  }

  const seenBudgetCategories=new Set<string>();
  const dedupedBudgets=(payload.budgets||[]).filter((b:any)=>{
    const k=String(b.category||"Other").trim().toLowerCase();
    if(seenBudgetCategories.has(k))return false;
    seenBudgetCategories.add(k);
    return true;
  });

  const simpleRows=[
    ["assets",payload.assets||[],(x:any)=>{
      const id=resolveMappedUuid("asset",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        name:x.name||"Asset",
        type:x.type||"other",
        purchase_value:Number(x.purchaseValue||0),
        current_value:Number(x.currentValue||0),
        purchase_date:normalizeDate(x.purchaseDate)
      };
    }],

    ["liabilities",payload.liabilities||[],(x:any)=>{
      const id=resolveMappedUuid("liability",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        name:x.name||"Liability",
        original_amount:Number(x.originalAmount||0),
        outstanding_amount:Number(x.outstandingAmount||0)
      };
    }],

    ["goals",payload.goals||[],(x:any)=>{
      const id=resolveMappedUuid("goal",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        name:x.name||"Goal",
        target:Number(x.target||0),
        current:Number(x.current||0),
        deadline:normalizeDate(x.deadline)
      };
    }],

    ["budgets",dedupedBudgets,(x:any)=>{
      const cat=String(x.category||"Other").trim()||"Other";
      const id=resolveMappedUuid("budget",x.id)||existingBudgetsByCat.get(cat.toLowerCase());
      return {
        user_id:uid,
        ...(id?{id}:{}),
        category:cat,
        monthly_limit:Number(x.monthlyLimit||0),
        rollover:!!x.rollover,
        unused_action:x.unusedAction??(x.rollover?"carry_over":"transfer_to_savings"),
        ...(x.createdAt?{created_at:x.createdAt}:{}),
        is_deleted:false,
        deleted_at:null,
      };
    }],

    ["recurring_rules",payload.recurring||[],(x:any)=>{
      const id=resolveMappedUuid("recurring",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        name:x.name||"Recurring",
        account_id:accountIdMap.get(String(x.accountId||""))||null,
        amount:Number(x.amount||0),
        type:x.type||"expense",
        category:x.category||"Other",
        merchant:x.merchant||null,
        frequency:x.frequency||"monthly",
        next_run:x.nextRun||new Date().toISOString(),
        active:x.active!==false,
        ...(x.anchorDay!==undefined&&x.anchorDay!==null?{anchor_day:Number(x.anchorDay)}:{})
      };
    }],

    ["investment_transactions",(payload.investmentTransactions||[]).filter((x:any)=>holdingIdMap.has(String(x.holdingId||""))||isUuid(x.holdingId)),(x:any)=>{
      const id=resolveMappedUuid("investment_transaction",x.id);
      const holdingId=holdingIdMap.get(String(x.holdingId||""))||(isUuid(x.holdingId)?x.holdingId:undefined);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        holding_id:holdingId,
        transaction_date:x.date||new Date().toISOString(),
        type:x.type||"buy",
        quantity:Number(x.quantity||0),
        price:Number(x.price||0),
        fees:Number(x.fees||0),
        note:x.note||null
      };
    }],

    ["fixed_deposits",payload.fixedDeposits||[],(x:any)=>{
      const id=resolveMappedUuid("fixed_deposit",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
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
      };
    }],

    ["savings_sweeps",payload.savingsSweeps||[],(x:any)=>{
      const id=resolveMappedUuid("savings_sweep",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        sweep_month:String(x.month||new Date().toISOString().slice(0,7)),
        swept_at:x.sweptAt||new Date().toISOString(),
        total_swept:Number(x.totalSwept||0),
        breakdown:Array.isArray(x.breakdown)?x.breakdown:[],
        destination_account_id:accountIdMap.get(String(x.destinationAccountId||""))||null
      };
    }],

    ["documents",payload.documents||[],(x:any)=>{
      const id=resolveMappedUuid("document",x.id);
      return {
        user_id:uid,
        ...(id?{id}:{}),
        title:x.name||"Document",
        file_name:x.fileName||x.name||null,
        category:x.category||"General",
        mime_type:x.mimeType||null,
        storage_path:x.fileUri||x.uri||null,
        file_size:x.size??null,
        amount:x.amount??null,
        document_date:normalizeDate(x.documentDate),
        notes:x.notes||null
      };
    }]
  ] as any[];

  for(const [table,items,mapper] of simpleRows){
    if(!items.length)continue;

    const rows=items.map(mapper);

    const conflictOptions=table==="savings_sweeps"?{onConflict:"user_id,sweep_month"}:undefined;
    let {error}=await supabase!
      .from(table)
      .upsert(rows,conflictOptions);

    if(error && table==="recurring_rules" && String(error.message||"").includes("anchor_day")){
      const fallbackRows=rows.map(({anchor_day:_ignored,...rest}:any)=>rest);
      const retry=await supabase!.from(table).upsert(fallbackRows);
      error=retry.error;
    }

    if(error){
      const msg=String(error.message||"");
      if(
        (table==="fixed_deposits"||table==="documents"||table==="investment_transactions"||table==="savings_sweeps")&&
        (msg.includes("does not exist")||msg.includes("schema cache"))
      ){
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
  const batchSize = 6;
  for (let i = 0; i < tables.length; i += batchSize) {
    const chunk = tables.slice(i, i + batchSize);
    await Promise.all(
      chunk.map(async (table) => {
        try {
          const { error } = await supabase!.from(table).delete().eq("user_id", resolvedUid);
          if (error) {
            const msg = String(error.message || "");
            if (!msg.includes("does not exist") && !msg.includes("schema cache")) {
              failedTables.push(`${table}: ${msg}`);
            }
          }
        } catch (e: any) {
          failedTables.push(`${table}: ${e?.message || "delete failed"}`);
        }
      })
    );
  }

  if (failedTables.length > 0) {
    logger.error("Cloud user data purge had errors");
    throw new Error(`Could not purge cloud tables: ${failedTables.join("; ")}`);
  }

  // Best-effort purge of private uploaded files in 'finance-vault/<uid>/*'
  try {
    const { data: objects } = await supabase.storage.from("finance-vault").list(resolvedUid, { limit: 1000 });
    if (Array.isArray(objects) && objects.length > 0) {
      const paths = objects
        .map((obj) => obj?.name)
        .filter((name): name is string => typeof name === "string" && name.length > 0)
        .map((name) => `${resolvedUid}/${name}`);
      if (paths.length > 0) {
        await supabase.storage.from("finance-vault").remove(paths).catch(() => undefined);
      }
    }
  } catch {
    // Ignore if storage bucket does not exist on this project
  }

  await clearCloudEntityMappings();
}

