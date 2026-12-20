import {Account,Transaction} from "./types";

export type SyncRecord = {
  id:string;
  amount:number;
  date:string;
  accountId?:string;
  externalId?:string;
  merchant?:string;
  category?:string;
  type?:string;
};

export type ReconcileDecision =
  "keep_local"|
  "keep_cloud"|
  "merge"|
  "duplicate";

export type TransactionConflict = {
  local:Transaction;
  cloud:Transaction;
};

/*
 * Normalize values before identity comparison.
 */
function clean(value:any){
  return String(value??"").trim().toLowerCase();
}

function normalizedDate(value:any){
  if(!value)return "";

  const s=String(value);

  /*
   * Compare timestamps to the minute.
   * This handles Z / +00:00 / equivalent ISO representations.
   */
  const d=new Date(s);

  if(!Number.isNaN(d.getTime())){
    return d.toISOString().slice(0,16).toLowerCase();
  }

  return s.slice(0,16).toLowerCase();
}

/*
 * Strong fingerprint.
 *
 * Used when account identity is available.
 */
export function fingerprint(
  t:Partial<Transaction>|SyncRecord
){
  return [
    clean(t.accountId),
    clean(t.externalId),
    Number(t.amount||0).toFixed(2),
    clean(t.type),
    clean(t.merchant),
    normalizedDate(t.date)
  ].join("|");
}

/*
 * Logical fingerprint.
 *
 * IMPORTANT:
 * accountId and externalId are intentionally excluded.
 *
 * This allows a local transaction such as:
 *
 * account=a1
 *
 * to match an old cloud transaction where:
 *
 * account_id=NULL
 */
export function logicalFingerprint(
  t:Partial<Transaction>|SyncRecord
){
  return [
    Number(t.amount||0).toFixed(2),
    clean(t.type),
    clean(t.merchant),
    normalizedDate(t.date)
  ].join("|");
}

/*
 * Build a deterministic map.
 *
 * If cloud contains duplicate copies of the same logical
 * transaction, keep the first record and ignore later copies.
 */
function buildLogicalBuckets(
  transactions:Transaction[]
){
  const map=new Map<string,Transaction[]>();

  for(const t of transactions){
    const key=logicalFingerprint(t);
    const bucket=map.get(key);
    if(bucket){
      bucket.push(t);
    }else{
      map.set(key,[t]);
    }
  }

  return map;
}

export function reconcileTransactions(
  local:Transaction[],
  cloud:Transaction[],
  cloudToLocalAccountId?:Map<string,string>
){
  const remapAccountId=(rawId?:string)=>
    rawId && cloudToLocalAccountId?.get(String(rawId))
      ? cloudToLocalAccountId.get(String(rawId))!
      : rawId;

  const merged:Transaction[]=[];
  const duplicates:Transaction[]=[];
  const localOnly:Transaction[]=[];
  const cloudOnly:Transaction[]=[];
  const conflicts:TransactionConflict[]=[];

  /*
   * =========================================================
   * 1. EXACT ID MATCH
   * =========================================================
   */

  const cloudById=new Map<string,Transaction>();

  for(const t of cloud){

    const id=String(t.id);

    if(!cloudById.has(id)){
      cloudById.set(id,t);
    }
  }

  /*
   * =========================================================
   * 2. LOGICAL MATCH
   * =========================================================
   *
   * Used for legacy/orphan cloud rows.
   */

  const cloudByLogicalFingerprint=
    buildLogicalBuckets(cloud);

  const matchedCloudIds=new Set<string>();

  /*
   * =========================================================
   * 3. MATCH LOCAL → CLOUD
   * =========================================================
   */

  for(const localTx of local){

    const localId=String(localTx.id);

    /*
     * First priority: exact transaction ID.
     */
    const exactCloud=
      cloudById.get(localId);

    if(exactCloud){

      matchedCloudIds.add(
        String(exactCloud.id)
      );

      duplicates.push(localTx);

      const resolvedAccountId=remapAccountId(exactCloud.accountId)??localTx.accountId;
      const resolvedDestId=remapAccountId(exactCloud.destinationAccountId)??localTx.destinationAccountId;

      merged.push({
        ...localTx,
        ...exactCloud,

        /*
         * Local ID remains the application's identity.
         */
        id:localTx.id,

        /*
         * Never replace a valid local account with NULL or unmapped cloud UUID.
         */
        accountId:resolvedAccountId,
        destinationAccountId:resolvedDestId,

        date:
          exactCloud.date ??
          localTx.date,

        merchant:
          exactCloud.merchant ??
          localTx.merchant,

        category:
          exactCloud.category ??
          localTx.category,

        note:
          exactCloud.note ??
          localTx.note,

        paymentMethod:
          exactCloud.paymentMethod ??
          localTx.paymentMethod,

        externalId:
          exactCloud.externalId ??
          localTx.externalId,

        source:
          localTx.source==="sync"
            ? exactCloud.source
            : localTx.source
      });

      continue;
    }

    /*
     * Second priority: logical fingerprint (ignoring differing externalIds).
     */
    const logicalKey=
      logicalFingerprint(localTx);

    const candidates=
      cloudByLogicalFingerprint.get(
        logicalKey
      ) || [];

    const logicalCloud=candidates.find(c=>{
      if(matchedCloudIds.has(String(c.id)))return false;
      if(
        localTx.externalId &&
        c.externalId &&
        localTx.externalId!==c.externalId
      ){
        return false;
      }
      return true;
    });

    if(
      logicalCloud
    ){

      matchedCloudIds.add(
        String(logicalCloud.id)
      );

      duplicates.push(localTx);

      const resolvedAccountId=remapAccountId(logicalCloud.accountId)??localTx.accountId;
      const resolvedDestId=remapAccountId(logicalCloud.destinationAccountId)??localTx.destinationAccountId;

      merged.push({
        ...localTx,
        ...logicalCloud,

        /*
         * IMPORTANT:
         * Keep local ID because this is the ID
         * used by the application.
         */
        id:localTx.id,

        /*
         * Preserve local account when cloud account
         * is NULL or unmapped cloud UUID.
         */
        accountId:resolvedAccountId,
        destinationAccountId:resolvedDestId,

        date:
          logicalCloud.date ??
          localTx.date,

        merchant:
          logicalCloud.merchant ??
          localTx.merchant,

        category:
          logicalCloud.category ??
          localTx.category,

        note:
          logicalCloud.note ??
          localTx.note,

        paymentMethod:
          logicalCloud.paymentMethod ??
          localTx.paymentMethod,

        externalId:
          logicalCloud.externalId ??
          localTx.externalId,

        source:
          localTx.source==="sync"
            ? logicalCloud.source
            : localTx.source
      });

      continue;
    }

    /*
     * No cloud match.
     */
    localOnly.push(localTx);
    merged.push(localTx);
  }

  /*
   * =========================================================
   * 4. CLOUD-ONLY RECORDS
   * =========================================================
   */

  for(const cloudTx of cloud){

    const cloudId=
      String(cloudTx.id);

    if(
      matchedCloudIds.has(cloudId)
    ){
      continue;
    }

    const logicalKey=
      logicalFingerprint(cloudTx);

    const representedLocally=
      local.some(
        localTx=>
          logicalFingerprint(localTx)===logicalKey &&
          !(
            localTx.externalId &&
            cloudTx.externalId &&
            localTx.externalId!==cloudTx.externalId
          ) &&
          !(
            cloudTx.externalId &&
            !localTx.externalId
          )
      );

    if(representedLocally){
      continue;
    }

    const normalizedCloudTx:Transaction={
      ...cloudTx,
      accountId:remapAccountId(cloudTx.accountId)??cloudTx.accountId,
      destinationAccountId:remapAccountId(cloudTx.destinationAccountId)??cloudTx.destinationAccountId,
    };

    cloudOnly.push(normalizedCloudTx);
    merged.push(normalizedCloudTx);
  }

  /*
   * =========================================================
   * 5. EXTERNAL ID CONFLICT DETECTION
   * =========================================================
   */

  const byExternal=
    new Map<string,Transaction>();

  for(const t of merged){

    if(!t.externalId){
      continue;
    }

    const key=
      `${t.accountId||""}:${t.externalId}`;

    const old=
      byExternal.get(key);

    if(
      old &&
      old.id!==t.id
    ){

      const localRecord=
        local.find(
          x=>x.id===old.id
        );

      const cloudRecord=
        cloud.find(
          x=>x.id===t.id
        );

      if(
        localRecord &&
        cloudRecord
      ){

        conflicts.push({
          local:localRecord,
          cloud:cloudRecord
        });
      }

      continue;
    }

    byExternal.set(key,t);
  }

  /*
   * =========================================================
   * 6. FINAL ID UNIQUENESS
   * =========================================================
   */

  const seenIds=
    new Set<string>();

  const unique=
    merged.filter(t=>{

      const id=
        String(t.id);

      if(seenIds.has(id)){
        return false;
      }

      seenIds.add(id);

      return true;
    });

  return {
    transactions:unique,
    duplicates,
    conflicts,
    localOnly,
    cloudOnly
  };
}

export function buildCloudToLocalAccountIdMap(
  local: Account[],
  cloud: Account[]
): Map<string, string> {
  const byId = new Map(cloud.map((x) => [String(x.id), x]));
  const byName = new Map(
    cloud
      .filter((x) => x?.name)
      .map((x) => [String(x.name).trim().toLowerCase(), x])
  );
  const map = new Map<string, string>();
  for (const localAccount of local) {
    const localId = String(localAccount.id);
    let cloudAccount = byId.get(localId);
    if (!cloudAccount) {
      const nameKey = String(localAccount.name || "").trim().toLowerCase();
      if (nameKey) cloudAccount = byName.get(nameKey);
    }
    if (cloudAccount) {
      map.set(String(cloudAccount.id), localId);
    }
  }
  return map;
}

export function reconcileAccounts(
  local: Account[],
  cloud: Account[],
  options?: { preserveBalanceIds?: Set<string> }
){
  const byId = new Map(
    cloud.map(x=>[
      String(x.id),
      x
    ])
  );

  const byName = new Map(
    cloud
      .filter(x=>x?.name)
      .map(x=>[
        String(x.name).trim().toLowerCase(),
        x
      ])
  );

  const matchedCloudIds = new Set<string>();

  const result = local.map(localAccount=>{
    const localId = String(localAccount.id);

    let cloudAccount =
      byId.get(localId);

    if(!cloudAccount){
      const nameKey =
        String(localAccount.name||"")
          .trim()
          .toLowerCase();

      if(nameKey){
        cloudAccount = byName.get(nameKey);
      }
    }

    if(cloudAccount){
      matchedCloudIds.add(
        String(cloudAccount.id)
      );

      const keepLocalBalance = options?.preserveBalanceIds?.has(localId);

      return {
        ...localAccount,
        ...cloudAccount,
        id:localAccount.id,
        balance: keepLocalBalance ? localAccount.balance : cloudAccount.balance,
      };
    }

    return localAccount;
  });

  for(const cloudAccount of cloud){
    if(
      !matchedCloudIds.has(
        String(cloudAccount.id)
      ) &&
      !local.some(localAccount=>{
        const nameA =
          String(localAccount.name||"")
            .trim()
            .toLowerCase();

        const nameB =
          String(cloudAccount.name||"")
            .trim()
            .toLowerCase();

        return (
          String(localAccount.id) ===
            String(cloudAccount.id) ||
          (!!nameA && nameA===nameB)
        );
      })
    ){
      result.push(cloudAccount);
    }
  }

  return result;
}
