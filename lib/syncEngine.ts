import NetInfo from "@react-native-community/netinfo";
import {loadSyncQueue,removeSyncOperation,updateSyncOperation,SyncOperation} from "./syncQueue";
import {supabase} from "./supabase";
import {hasSeenExternalId,rememberExternalId} from "./idempotency";

export type EngineResult={processed:number;failed:number;offline:boolean};
const tableFor=(entity:string)=>({
 accounts:"accounts",transactions:"transactions",assets:"assets",liabilities:"liabilities",
 goals:"goals",budgets:"budgets",holdings:"holdings",recurring:"recurring_rules"
 } as Record<string,string>)[entity];

export async function processSyncQueue():Promise<EngineResult>{
 const net=await NetInfo.fetch();
 if(!net.isConnected)return {processed:0,failed:0,offline:true};
 if(!supabase)return {processed:0,failed:0,offline:true};
 const q=await loadSyncQueue();let processed=0,failed=0;
 for(const op of q.slice(0,50)){
  try{
   const table=tableFor(op.entity);if(!table){await removeSyncOperation(op.id);continue}
   const {data:{user}}=await supabase.auth.getUser();if(!user){failed++;continue}
   if(op.action==="upsert"&&op.entity==="transactions"&&op.payload?.externalId&&await hasSeenExternalId(op.payload.externalId)){await removeSyncOperation(op.id);continue}
   if(op.action==="delete"){
    const {error}=await supabase.from(table).delete().eq("id",op.entityId).eq("user_id",user.id);
    if(error)throw error;
   }else{
     const row:any={
       ...op.payload,
       user_id:user.id,
       client_version:op.version,
       updated_at:new Date().toISOString()
     };

     /*
      * Supabase budgets.id is UUID.
      *
      * Legacy local budget IDs such as b1/b2 must never
      * be sent into the UUID column.
      *
      * For legacy budget queue operations, omit id and let
      * Supabase generate the UUID.
      */
     if(
       op.entity==="budgets" &&
       typeof op.entityId==="string" &&
       !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(op.entityId)
     ){
       console.log(
         "SYNC SKIP LEGACY BUDGET ID",
         op.entityId
       );
     }else{
       row.id=op.entityId;
     }

     const {error}=await supabase
       .from(table)
       .upsert(row);

     if(error)throw error;
   }
   if(op.entity==="transactions")await rememberExternalId(op.payload?.externalId);await removeSyncOperation(op.id);processed++;
  }catch(e){
   failed++;
   await updateSyncOperation(op.id,{attempts:op.attempts+1,lastError:"Sync failed"});
  }
 }
 return {processed,failed,offline:false};
}
