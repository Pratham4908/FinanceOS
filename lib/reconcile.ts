import { chooseLatest } from "./syncQueue";
import { Account, Transaction } from "./types";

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
  cloudToLocalAccountId?:Map<string,string>,
  options?:{
    pendingEditIds?:Set<string>;
    pendingDeleteIds?:Set<string>;
  }
){
  const pendingEditIds=options?.pendingEditIds;
  const pendingDeleteIds=options?.pendingDeleteIds;

  const remapAccountId=(rawId?:string)=>
    rawId && cloudToLocalAccountId?.get(String(rawId))
      ? cloudToLocalAccountId.get(String(rawId))!
      : rawId;

  const accountsCompatible=(localAccId?:string,cloudAccId?:string)=>{
    const remapped=remapAccountId(cloudAccId);
    if(localAccId && remapped && String(localAccId)!==String(remapped)){
      return false;
    }
    return true;
  };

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

  const localById=new Map<string,Transaction>();
  for(const t of local){
    if(t?.id)localById.set(String(t.id),t);
  }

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

  const localByLogicalFingerprint=
    buildLogicalBuckets(local);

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

    if(pendingDeleteIds?.has(localId)){
      continue;
    }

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
      const localPending=pendingEditIds?.has(localId);
      const localWins=
        localPending ||
        (
          (localTx.clientVersion!==undefined || localTx.updatedAt!==undefined) &&
          chooseLatest(localTx as any,exactCloud as any)===localTx
        );

      merged.push(
        localWins
          ? {
              ...exactCloud,
              ...localTx,
              id:localTx.id,
              accountId:localTx.accountId??resolvedAccountId,
              destinationAccountId:localTx.destinationAccountId??resolvedDestId,
            }
          : {
              ...localTx,
              ...exactCloud,
              id:localTx.id,
              accountId:resolvedAccountId,
              destinationAccountId:resolvedDestId,
              date:exactCloud.date??localTx.date,
              merchant:exactCloud.merchant??localTx.merchant,
              category:exactCloud.category??localTx.category,
              note:exactCloud.note??localTx.note,
              paymentMethod:exactCloud.paymentMethod??localTx.paymentMethod,
              externalId:exactCloud.externalId??localTx.externalId,
              source:localTx.source==="sync"?exactCloud.source:localTx.source,
            }
      );

      continue;
    }

    /*
     * Second priority: logical fingerprint (same/compatible account, compatible externalIds).
     */
    const logicalKey=
      logicalFingerprint(localTx);

    const candidates=
      cloudByLogicalFingerprint.get(
        logicalKey
      ) || [];

    const logicalCloud=candidates.find(c=>{
      if(matchedCloudIds.has(String(c.id)))return false;
      if(!accountsCompatible(localTx.accountId,c.accountId))return false;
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
      const localPending=pendingEditIds?.has(localId);
      const localWins=
        localPending ||
        (
          (localTx.clientVersion!==undefined || localTx.updatedAt!==undefined) &&
          chooseLatest(localTx as any,logicalCloud as any)===localTx
        );

      merged.push(
        localWins
          ? {
              ...logicalCloud,
              ...localTx,
              id:localTx.id,
              accountId:localTx.accountId??resolvedAccountId,
              destinationAccountId:localTx.destinationAccountId??resolvedDestId,
            }
          : {
              ...localTx,
              ...logicalCloud,
              id:localTx.id,
              accountId:resolvedAccountId,
              destinationAccountId:resolvedDestId,
              date:logicalCloud.date??localTx.date,
              merchant:logicalCloud.merchant??localTx.merchant,
              category:logicalCloud.category??localTx.category,
              note:logicalCloud.note??localTx.note,
              paymentMethod:logicalCloud.paymentMethod??localTx.paymentMethod,
              externalId:logicalCloud.externalId??localTx.externalId,
              source:localTx.source==="sync"?logicalCloud.source:localTx.source,
            }
      );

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
      matchedCloudIds.has(cloudId) ||
      pendingDeleteIds?.has(cloudId)
    ){
      continue;
    }

    const logicalKey=
      logicalFingerprint(cloudTx);

    const localBucket=localByLogicalFingerprint.get(logicalKey) || [];
    const representedLocally=
      localBucket.some(
        localTx=>
          accountsCompatible(localTx.accountId,cloudTx.accountId) &&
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

      const localRecord=localById.get(String(old.id));
      const cloudRecord=cloudById.get(String(t.id));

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

function accountFullIdentityKey(a: Account): string {
  return [
    clean(a.name),
    clean(a.type),
    clean(a.institution),
    clean((a as Account & { accountNumber?: string }).accountNumber),
  ].join("|");
}

function accountStrongKey(a: Account): string {
  return [clean(a.name), clean(a.type), clean(a.institution)].join("|");
}

function accountWeakKey(a: Account): string {
  return [clean(a.name), clean(a.type)].join("|");
}

function indexUniqueAccounts(list: Account[]) {
  const byFull = new Map<string, Account>();
  const byStrong = new Map<string, Account | null>();
  const byWeak = new Map<string, Account | null>();
  const byNameOnly = new Map<string, Account | null>();

  for (const acc of list) {
    if (!acc) continue;
    const fk = accountFullIdentityKey(acc);
    if (!byFull.has(fk)) byFull.set(fk, acc);

    const sk = accountStrongKey(acc);
    byStrong.set(sk, byStrong.has(sk) ? null : acc);

    const wk = accountWeakKey(acc);
    byWeak.set(wk, byWeak.has(wk) ? null : acc);

    const nk = clean(acc.name);
    if (nk) {
      byNameOnly.set(nk, byNameOnly.has(nk) ? null : acc);
    }
  }
  return { byFull, byStrong, byWeak, byNameOnly };
}

function findUniqueCloudAccountMatch(
  localAcc: Account,
  cloudIndex: ReturnType<typeof indexUniqueAccounts>,
  localIndex: ReturnType<typeof indexUniqueAccounts>,
  cloudById: Map<string, Account>,
  usedCloudIds?: Set<string>
): Account | undefined {
  const byId = cloudById.get(String(localAcc.id));
  if (byId && (!usedCloudIds || !usedCloudIds.has(String(byId.id)))) return byId;

  const fk = accountFullIdentityKey(localAcc);
  const fullHit = cloudIndex.byFull.get(fk);
  if (fullHit && (!usedCloudIds || !usedCloudIds.has(String(fullHit.id)))) return fullHit;

  const sk = accountStrongKey(localAcc);
  const strongHit = cloudIndex.byStrong.get(sk);
  if (strongHit && (!usedCloudIds || !usedCloudIds.has(String(strongHit.id)))) return strongHit;

  const wk = accountWeakKey(localAcc);
  const weakLocalUnique = localIndex.byWeak.get(wk);
  const weakCloudUnique = cloudIndex.byWeak.get(wk);
  if (
    weakLocalUnique &&
    weakCloudUnique &&
    (!usedCloudIds || !usedCloudIds.has(String(weakCloudUnique.id))) &&
    (!localAcc.institution || !weakCloudUnique.institution || clean(localAcc.institution) === clean(weakCloudUnique.institution))
  ) {
    return weakCloudUnique;
  }

  const nk = clean(localAcc.name);
  if (nk && localIndex.byNameOnly.get(nk) && cloudIndex.byNameOnly.get(nk)) {
    const c = cloudIndex.byNameOnly.get(nk)!;
    if (
      (!usedCloudIds || !usedCloudIds.has(String(c.id))) &&
      (!localAcc.type || !c.type || clean(localAcc.type) === clean(c.type)) &&
      (!localAcc.institution || !c.institution || clean(localAcc.institution) === clean(c.institution))
    ) {
      return c;
    }
  }
  return undefined;
}

export function buildCloudToLocalAccountIdMap(
  local: Account[],
  cloud: Account[]
): Map<string, string> {
  const cloudById = new Map(cloud.map((x) => [String(x.id), x]));
  const cloudIndex = indexUniqueAccounts(cloud);
  const localIndex = indexUniqueAccounts(local);
  const usedCloudIds = new Set<string>();
  const map = new Map<string, string>();
  for (const localAccount of local) {
    const localId = String(localAccount.id);
    const cloudAccount = findUniqueCloudAccountMatch(
      localAccount,
      cloudIndex,
      localIndex,
      cloudById,
      usedCloudIds
    );
    if (cloudAccount) {
      const cid = String(cloudAccount.id);
      usedCloudIds.add(cid);
      map.set(cid, localId);
    }
  }
  return map;
}

export function reconcileAccounts(
  local: Account[],
  cloud: Account[],
  options?: {
    preserveBalanceIds?: Set<string>;
    pendingAccountIds?: Set<string>;
    pendingDeleteIds?: Set<string>;
  }
){
  const byId = new Map(
    cloud.map(x=>[
      String(x.id),
      x
    ])
  );
  const cloudIndex = indexUniqueAccounts(cloud);
  const localIndex = indexUniqueAccounts(local);
  const matchedCloudIds = new Set<string>();
  const matchedLocalIds = new Set<string>();

  const result: Account[] = [];
  for(const localAccount of local){
    const localId = String(localAccount.id);
    if(options?.pendingDeleteIds?.has(localId)){
      matchedLocalIds.add(localId);
      continue;
    }

    const cloudAccount = findUniqueCloudAccountMatch(
      localAccount,
      cloudIndex,
      localIndex,
      byId,
      matchedCloudIds
    );

    if(cloudAccount){
      matchedCloudIds.add(String(cloudAccount.id));
      matchedLocalIds.add(localId);

      const keepLocalBalance = options?.preserveBalanceIds?.has(localId);
      const localPending = options?.pendingAccountIds?.has(localId);
      const localWins =
        localPending ||
        (
          (localAccount.clientVersion !== undefined || localAccount.updatedAt !== undefined) &&
          chooseLatest(localAccount as any, cloudAccount as any) === localAccount
        );

      if(localWins){
        result.push({
          ...cloudAccount,
          ...localAccount,
          id:localAccount.id,
        });
      }else{
        result.push({
          ...localAccount,
          ...cloudAccount,
          id:localAccount.id,
          balance: keepLocalBalance ? localAccount.balance : cloudAccount.balance,
        });
      }
      continue;
    }

    result.push(localAccount);
  }

  for(const cloudAccount of cloud){
    const cid = String(cloudAccount.id);
    if(
      matchedCloudIds.has(cid) ||
      matchedLocalIds.has(cid) ||
      options?.pendingDeleteIds?.has(cid)
    ){
      continue;
    }
    result.push(cloudAccount);
  }

  return result;
}
