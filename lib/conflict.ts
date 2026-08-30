export type SyncRecord={id:string;client_version?:number;updated_at?:string;updatedAt?:string;deleted_at?:string|null};
export type Conflict<T=any>={id:string;local:T;remote:T;winner:"local"|"remote";reason:"version"|"timestamp"|"tie"};
export function recordVersion(x:SyncRecord){
  const v=Number(x.client_version);
  if(Number.isFinite(v)&&v>0)return v;
  const d=x.updatedAt||x.updated_at;
  const t=d?new Date(d).getTime():0;
  return Number.isFinite(t)?t:0;
}
export function resolveConflict<T extends SyncRecord>(local:T,remote:T):Conflict<T>{
  const lv=recordVersion(local),rv=recordVersion(remote);
  if(lv>rv)return{id:String(local.id),local,remote,winner:"local",reason:"version"};
  if(rv>lv)return{id:String(local.id),local,remote,winner:"remote",reason:"version"};
  const lt=new Date(local.updatedAt||local.updated_at||0).getTime();
  const rt=new Date(remote.updatedAt||remote.updated_at||0).getTime();
  if(lt>rt)return{id:String(local.id),local,remote,winner:"local",reason:"timestamp"};
  if(rt>lt)return{id:String(local.id),local,remote,winner:"remote",reason:"timestamp"};
  return{id:String(local.id),local,remote,winner:"local",reason:"tie"};
}
export function mergeVersioned<T extends SyncRecord>(local:T[],remote:T[]){
 const rm=new Map(remote.map(x=>[String(x.id),x]));
 const out:T[]=[];const conflicts:Conflict<T>[]=[];
 for(const r of local){
  const other=rm.get(String(r.id));
  if(!other){out.push(r);continue}
  const c=resolveConflict(r,other);conflicts.push(c);out.push(c.winner==="local"?r:other);rm.delete(String(r.id));
 }
 for(const r of rm.values())out.push(r);
 return{records:out,conflicts};
}
