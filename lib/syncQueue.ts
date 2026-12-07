import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey } from "./privateStorage";
const KEY="finance-os-sync-queue-v1";
export type SyncOperation={id:string;entity:string;entityId:string;action:"upsert"|"delete";payload:any;version:number;createdAt:string;attempts:number;lastError?:string};
export async function loadSyncQueue():Promise<SyncOperation[]>{
 try{const raw=await AsyncStorage.getItem(getPrivateStorageKey(KEY));return raw?JSON.parse(raw):[]}catch{return[]}
}
export async function saveSyncQueue(q:SyncOperation[]){await AsyncStorage.setItem(getPrivateStorageKey(KEY),JSON.stringify(q))}
export async function enqueueSync(
  entity:string,
  entityId:string,
  action:"upsert"|"delete",
  payload:any,
  version=Date.now()
){
  const q=await loadSyncQueue();

  const next:SyncOperation={
    id:`op_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
    entity,
    entityId,
    action,
    payload,
    version,
    createdAt:new Date().toISOString(),
    attempts:0
  };

  const filtered=q.filter(
    x=>!(x.entity===entity && x.entityId===entityId)
  );

  await saveSyncQueue([
    ...filtered,
    next
  ]);

  return next;
}
export async function removeSyncOperation(id:string){const q=await loadSyncQueue();await saveSyncQueue(q.filter(x=>x.id!==id))}
export async function updateSyncOperation(id:string,patch:Partial<SyncOperation>){const q=await loadSyncQueue();await saveSyncQueue(q.map(x=>x.id===id?{...x,...patch}:x))}
export function chooseLatest<T extends {version?:number;updated_at?:string;updatedAt?:string}>(local:T,remote:T){
 const lv=Number(local.version||new Date(local.updatedAt||local.updated_at||0).getTime());
 const rv=Number(remote.version||new Date(remote.updatedAt||remote.updated_at||0).getTime());
 return lv>=rv?local:remote;
}
