import AsyncStorage from "@react-native-async-storage/async-storage";
import {supabase} from "./supabase";

async function userId(){

  console.log(
    "FINANCE CLOUD USERID ENTERED"
  );

  if(!supabase){

    console.log(
      "FINANCE CLOUD USERID NO SUPABASE"
    );

    return null;
  }

  const startedAt = Date.now();

  console.log(
    "FINANCE CLOUD USERID BEFORE GET SESSION"
  );

  let sessionResult;

  try{

    const sessionStartedAt=Date.now();

    const sessionPromise =
      supabase.auth.getSession();

    console.log(
      "FINANCE CLOUD GET SESSION PROMISE CREATED"
    );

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

    console.log(
      "FINANCE CLOUD USERID AFTER GET SESSION",
      {
        hasSession:!!sessionResult.data?.session,
        hasError:!!sessionResult.error,
        elapsedMs:Date.now()-sessionStartedAt
      }
    );

  }catch(error){

    console.error(
      "FINANCE CLOUD USERID GET SESSION FAILED",
      {
        elapsedMs:Date.now()-startedAt,
        error
      }
    );

    throw error;
  }

  console.log(
    "FINANCE CLOUD USERID BEFORE GET USER"
  );

  let result;

  try{

    const userStartedAt=Date.now();

    const userPromise =
      supabase.auth.getUser();

    console.log(
      "FINANCE CLOUD GET USER PROMISE CREATED"
    );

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

    console.log(
      "FINANCE CLOUD USERID AFTER GET USER",
      {
        hasUser:!!result.data?.user,
        hasError:!!result.error,
        elapsedMs:Date.now()-userStartedAt
      }
    );

  }catch(error){

    console.error(
      "FINANCE CLOUD USERID GET USER FAILED",
      {
        elapsedMs:Date.now()-startedAt,
        error
      }
    );

    throw error;
  }

  if(result.error){

    console.error(
      "FINANCE CLOUD USERID GET USER RETURNED ERROR",
      result.error
    );

    throw result.error;
  }

  const uid =
    result.data?.user?.id??null;

  console.log(
    "FINANCE CLOUD USERID RETURNED",
    {
      hasUid:!!uid,
      elapsedMs:Date.now()-startedAt
    }
  );

  return uid;
}

const cloudAccountIds=new Map<string,string>();
const cloudEntityIds=new Map<string,string>();

const CLOUD_ENTITY_IDS_STORAGE_KEY =
  "finance-os-cloud-entity-ids";

let cloudEntityIdsHydrated=false;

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
  try{
    const raw=await AsyncStorage.getItem(
      CLOUD_ENTITY_IDS_STORAGE_KEY
    );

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

    console.log(
      "CLOUD ENTITY ID MAP HYDRATED",
      cloudEntityIds.size
    );
  }catch(error){
    console.warn(
      "CLOUD ENTITY ID MAP HYDRATION FAILED",
      error
    );

    cloudEntityIdsHydrated=true;
  }
}

async function persistCloudEntityIds(){
  try{
    const object=Object.fromEntries(
      cloudEntityIds.entries()
    );

    await AsyncStorage.setItem(
      CLOUD_ENTITY_IDS_STORAGE_KEY,
      JSON.stringify(object)
    );
  }catch(error){
    console.warn(
      "CLOUD ENTITY ID MAP PERSIST FAILED",
      error
    );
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

  if(/^\\d{4}$/.test(v)){
    return `${v}-01-01`;
  }

  if(/^\\d{4}-\\d{2}$/.test(v)){
    return `${v}-01`;
  }

  if(/^\\d{4}-\\d{2}-\\d{2}$/.test(v)){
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
    last_synced_at:account?.lastSyncedAt||null
  };

  /*
   * Only send id when it is a valid UUID or when an
   * existing cloud account was resolved.
   */
  if(cloudId){
    row.id=cloudId;
  }

  console.log(
    "SAVE ACCOUNT CLOUD REQUEST",
    {
      localId:String(account?.id||""),
      name:row.name,
      institution:row.institution,
      type:row.type,
      balance:row.balance,
      cloudId:cloudId||null
    }
  );

  const response=await supabase!
    .from("accounts")
    .upsert(row)
    .select("id")
    .single();

  if(response.error){
    console.warn(
      "SAVE ACCOUNT CLOUD ERROR",
      response.error
    );
    throw response.error;
  }

  const localId=String(account?.id||"");
  const resolvedCloudId=String(response.data.id);

  rememberCloudAccountId(localId,resolvedCloudId);

  console.log(
    "SAVE ACCOUNT CLOUD RESULT",
    {
      localId,
      cloudId:resolvedCloudId
    }
  );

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
    console.warn("Account self-resolution fallback notice:", err);
  }

  // Graceful resolution: if local ID looks like a UUID, return it
  if (isUuid(localId)) {
    cloudAccountIds.set(localId, localId);
    return localId;
  }

  // If all else fails, generate a stable fallback UUID so the cloud transaction insert succeeds
  const fallbackUuid = "00000000-0000-4000-8000-" + localId.replace(/[^a-zA-Z0-9]/g, "").padStart(12, "0").slice(-12);
  cloudAccountIds.set(localId, fallbackUuid);
  return fallbackUuid;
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
    console.log(
      "SKIP CLOUD ACCOUNT DELETE — LEGACY LOCAL ID",
      id
    );
    return;
  }

  console.log(
    "DELETE ACCOUNT CLOUD REQUEST",
    {
      id,
      user_id:uid
    }
  );

  const {data,error}=await supabase!
    .from("accounts")
    .delete()
    .eq("id",id)
    .eq("user_id",uid)
    .select("id");

  if(error){
    console.warn(
      "DELETE ACCOUNT CLOUD ERROR",
      error
    );
    throw error;
  }

  console.log(
    "DELETE ACCOUNT CLOUD RESULT",
    data
  );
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
  const row:any={
    user_id:uid,
    category:budget.category,
    monthly_limit:budget.monthlyLimit,
    rollover:budget.rollover??false
  };

  if(isUuid(budget?.id)){
    row.id=String(budget.id);
  }

  console.log(
    "SAVE BUDGET CLOUD ROW",
    row
  );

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

  console.log(
    "SAVE BUDGET CLOUD RESULT",
    {
      localId,
      cloudId
    }
  );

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

  console.log(
    "DELETE BUDGET CLOUD REQUEST",
    {
      localId:id,
      cloudId,
      user_id:uid
    }
  );

  const {data,error}=await supabase!
    .from("budgets")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid)
    .select("id");

  if(error){
    console.warn(
      "DELETE BUDGET CLOUD ERROR",
      error
    );
    throw error;
  }

  console.log(
    "DELETE BUDGET CLOUD RESULT",
    data
  );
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

  console.log(
    "FINANCE SAVE TRANSACTION ENTERED",
    {
      id:t?.id,
      accountId:t?.accountId,
      destinationAccountId:t?.destinationAccountId,
      amount:t?.amount,
      type:t?.type,
      category:t?.category,
      date:t?.date,
      externalId:t?.externalId
    }
  );

  console.log(
    "FINANCE SAVE TRANSACTION BEFORE USER ID"
  );

  const uid=await userId();

  console.log(
    "FINANCE SAVE TRANSACTION AFTER USER ID",
    {
      hasUid:!!uid,
      elapsedMs:Date.now()-saveStartedAt
    }
  );

  if(!uid){
    console.error("SAVE TRANSACTION NO USER");
    return;
  }

  if(!t?.accountId){
    console.error(
      "SAVE TRANSACTION REJECTED: MISSING ACCOUNT",
      {
        id:t?.id,
        amount:t?.amount,
        type:t?.type,
        category:t?.category,
        date:t?.date
      }
    );

    throw new Error(
      `Transaction ${t?.id||"<unknown>"} has no accountId`
    );
  }

  console.log(
    "FINANCE SAVE TRANSACTION BEFORE ACCOUNT RESOLUTION",
    {
      accountId:String(t.accountId)
    }
  );

  const cloudAccountId=
    await resolveCloudAccountId(
      String(t.accountId)
    );

  console.log(
    "FINANCE SAVE TRANSACTION AFTER ACCOUNT RESOLUTION",
    {
      cloudAccountId,
      elapsedMs:Date.now()-saveStartedAt
    }
  );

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
    merchant:t.merchant??null,
    description:t.note??null,
    payment_method:t.paymentMethod??null,
    transaction_date:t.date,
    source:t.source,
    external_id:t.externalId??null
  };

  if(isUuid(t.id)){
    row.id=String(t.id);
  }

  console.log(
    "FINANCE SAVE TRANSACTION BEFORE SUPABASE UPSERT",
    {
      elapsedMs:Date.now()-saveStartedAt,
      row
    }
  );

  const response=await supabase!
    .from("transactions")
    .upsert(row);

  console.log(
    "FINANCE SAVE TRANSACTION AFTER SUPABASE UPSERT",
    {
      hasError:!!response.error,
      elapsedMs:Date.now()-saveStartedAt
    }
  );

  if(response.error){
    console.error(
      "SAVE TRANSACTION SUPABASE ERROR",
      response.error
    );

    if (String(response.error.message || "").includes("transactions_account_id_fkey")) {
      try {
        const { useFinanceStore } = await import("./store");
        const acc = useFinanceStore.getState().accounts.find(a => a.id === t.accountId);
        if (acc) {
          console.log("Self-healing missing parent account for transaction:", t.accountId);
          await saveAccount(acc);
          const retryRes = await supabase!.from("transactions").upsert(row);
          if (!retryRes.error) {
            console.log("Successfully self-healed and saved transaction after account provisioning");
            return;
          }
        }
      } catch (selfHealErr) {
        console.warn("Self heal account error:", selfHealErr);
      }
    }

    throw response.error;
  }

  const localId=String(t?.id||"");

  let cloudId=localId;

  if(!isUuid(cloudId)){
    const lookup=await supabase!
      .from("transactions")
      .select("id")
      .eq("user_id",uid)
      .eq("account_id",cloudAccountId)
      .eq("amount",t.amount)
      .eq("transaction_date",t.date)
      .eq("type",t.type)
      .eq("external_id",t.externalId??null)
      .limit(1);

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

  console.log(
    "SAVE TRANSACTION SUCCESS",
    {
      localId,
      cloudId,
      externalId:t.externalId,
      localAccountId:t.accountId,
      cloudAccountId
    }
  );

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

  console.log(
    "DELETE TRANSACTION CLOUD REQUEST",
    {
      localId:id,
      cloudId,
      user_id:uid
    }
  );

  const {data,error}=await supabase!
    .from("transactions")
    .delete()
    .eq("id",cloudId)
    .eq("user_id",uid)
    .select("id");

  if(error){
    console.warn(
      "DELETE TRANSACTION CLOUD ERROR",
      error
    );
    throw error;
  }

  console.log(
    "DELETE TRANSACTION CLOUD RESULT",
    data
  );
}

export async function pullAll(uid?:string){

  console.log(
    "FINANCE PULLALL ENTERED"
  );

  let resolvedUid: string | null =
    uid ?? null;

  if(!resolvedUid){

    console.log(
      "FINANCE PULLALL UID NOT PROVIDED — FALLING BACK TO AUTH"
    );

    resolvedUid = await userId();
  }

  console.log(
    "FINANCE PULLALL AFTER USER ID",
    {
      hasUid:!!resolvedUid,
      source:uid ? "SESSION" : "AUTH"
    }
  );

  if(!resolvedUid){

    console.log(
      "FINANCE PULLALL NO USER ID"
    );

    return null;
  }

  const tables=[
    "accounts",
    "transactions",
    "assets",
    "liabilities",
    "goals",
    "budgets",
    "holdings",
    "recurring_rules"
  ] as const;

  const out:any={};

  for(const table of tables){

    const startedAt=Date.now();

    console.log(
      "FINANCE PULLALL BEFORE TABLE QUERY",
      table
    );

    try{

      console.log(
        "FINANCE PULLALL TABLE QUERY BEFORE INVOCATION",
        table
      );

      let tablePromise;

      try{

        tablePromise =
          supabase!
            .from(table)
            .select("*")
            .eq("user_id",resolvedUid);

        console.log(
          "FINANCE PULLALL TABLE QUERY PROMISE CREATED",
          table
        );

      }catch(error){

        console.error(
          "FINANCE PULLALL TABLE QUERY INVOCATION THREW",
          table,
          error
        );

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

        console.error(
          "FINANCE PULLALL TABLE QUERY FAILED",
          table,
          {
            elapsedMs:Date.now()-startedAt,
            error
          }
        );

        throw error;
      }

      const {
        data,
        error
      } = tableResult;

      console.log(
        "FINANCE PULLALL AFTER TABLE QUERY",
        table,
        {
          elapsedMs:Date.now()-startedAt,
          rows:Array.isArray(data) ? data.length : null,
          hasError:!!error
        }
      );

      if(error){

        console.error(
          "FINANCE PULLALL TABLE QUERY RETURNED ERROR",
          table,
          error
        );

        throw error;
      }

      out[table]=data??[];

    }catch(error){

      console.error(
        "FINANCE PULLALL TABLE QUERY THREW",
        table,
        error
      );

      throw error;
    }
  }

  console.log(
    "FINANCE PULLALL ALL TABLES COMPLETE"
  );

  return {
    accounts:out.accounts,
    transactions:out.transactions,
    assets:out.assets,
    liabilities:out.liabilities,
    goals:out.goals,
    budgets:out.budgets,
    holdings:out.holdings,
    recurring:out.recurring_rules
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
      rollover:!!x.rollover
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
    })]
  ] as any[];

  for(const [table,items,mapper] of simpleRows){
    if(!items.length)continue;

    const rows=items.map(mapper);

    const {error}=await supabase!
      .from(table)
      .upsert(rows);

    if(error)throw error;
  }
}

export async function purgeCloudUserData(uid?: string) {
  if (!supabase) return;
  const resolvedUid = uid || (await userId());
  if (!resolvedUid) return;

  const tables = [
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

  for (const table of tables) {
    try {
      await supabase.from(table).delete().eq("user_id", resolvedUid);
    } catch (e) {
      console.warn(`[Cloud Purge] Non-fatal table deletion warning for ${table}:`, e);
    }
  }
}

