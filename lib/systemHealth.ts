import {supabase,isSupabaseConfigured} from "./supabase";
import {loadSyncQueue} from "./syncQueue";
import {getSecurityPrefs} from "./session";
import {useFinanceStore} from "./store";
import {getRealtimeStatus} from "./realtimeStatus";

export type HealthState="ok"|"warning"|"error";

export type HealthCheck={
  id:string;
  name:string;
  state:HealthState;
  message:string;
};

export type SystemHealth={
  checks:HealthCheck[];
  overall:HealthState;
};

function overallState(checks:HealthCheck[]):HealthState{

  if(checks.some(x=>x.state==="error")){
    return "error";
  }

  if(checks.some(x=>x.state==="warning")){
    return "warning";
  }

  return "ok";
}

export async function runSystemHealth():Promise<SystemHealth>{

  const checks:HealthCheck[]=[];

  /*
   * Supabase configuration
   */
  checks.push({
    id:"supabase",
    name:"Supabase",
    state:isSupabaseConfigured()?"ok":"error",
    message:isSupabaseConfigured()
      ?"Cloud backend configured"
      :"Supabase environment variables are missing"
  });

  /*
   * Cloud connectivity
   */
  let cloudReachable=false;

  try{

    if(supabase){

      const result=
        await supabase
          .from("accounts")
          .select("id")
          .limit(1);

      if(!result.error){
        cloudReachable=true;
      }
    }

  }catch{

    cloudReachable=false;
  }

  checks.push({
    id:"cloud",
    name:"Cloud database",
    state:
      !supabase
        ?"error"
        :cloudReachable
          ?"ok"
          :"error",
    message:
      !supabase
        ?"Supabase is not configured"
        :cloudReachable
          ?"Cloud database reachable"
          :"Cloud database unavailable"
  });

  /*
   * Authentication
   */
  let authenticated=false;

  try{

    if(supabase){

      const result=
        await supabase.auth.getSession();

      authenticated=
        !!result.data.session;
    }

  }catch{

    authenticated=false;
  }

  checks.push({
    id:"authentication",
    name:"Authentication",
    state:
      !supabase
        ?"error"
        :authenticated
          ?"ok"
          :"warning",
    message:
      !supabase
        ?"Supabase is not configured"
        :authenticated
          ?"Authenticated session active"
          :"No authenticated session"
  });

  /*
   * Local store
   */
  const store=
    useFinanceStore.getState();

  checks.push({
    id:"local",
    name:"Local storage",
    state:store.hydrated?"ok":"warning",
    message:store.hydrated
      ?"Finance data loaded locally"
      :"Finance data is still loading"
  });

  /*
   * Core data models
   */
  const models=[
    ["accounts",store.accounts],
    ["transactions",store.transactions],
    ["assets",store.assets],
    ["liabilities",store.liabilities],
    ["goals",store.goals],
    ["budgets",store.budgets],
    ["holdings",store.holdings],
    ["recurring",store.recurring]
  ] as const;

  const invalid=
    models.filter(
      ([,value])=>!Array.isArray(value)
    );

  checks.push({
    id:"data-models",
    name:"Data models",
    state:invalid.length?"error":"ok",
    message:invalid.length
      ?`${invalid.length} data model(s) unavailable`
      :"All core data models available"
  });

  /*
   * Sync queue
   */
  try{

    const queue=
      await loadSyncQueue();

    const failed=
      queue.filter(
        x=>x.attempts>0
      ).length;

    checks.push({
      id:"sync-queue",
      name:"Sync queue",
      state:
        failed>0
          ?"warning"
          :"ok",
      message:
        queue.length===0
          ?"No pending operations"
          :failed>0
            ?`${queue.length} pending, ${failed} failed/retrying`
            :`${queue.length} operation(s) waiting`
    });

  }catch{

    checks.push({
      id:"sync-queue",
      name:"Sync queue",
      state:"error",
      message:"Unable to read local sync queue"
    });

  }

  /*
   * Security preferences
   */
  try{

    const security=
      await getSecurityPrefs();

    checks.push({
      id:"security",
      name:"Security",
      state:"ok",
      message:
        security.biometricEnabled
          ?"App lock enabled"
          :"App lock disabled"
    });

  }catch{

    checks.push({
      id:"security",
      name:"Security",
      state:"error",
      message:"Unable to read security preferences"
    });

  }

  /*
   * Realtime
   */
  const realtime=getRealtimeStatus();

  checks.push({
    id:"realtime",
    name:"Live Sync",
    state:
      realtime==="connected"
        ?"ok"
        :realtime==="connecting"
          ?"warning"
          :"warning",
    message:
      realtime==="connected"
        ?"Realtime updates connected"
        :realtime==="connecting"
          ?"Connecting to realtime updates"
          :"Realtime updates not connected"
  });

  /*
   * Overall state
   */
  return {
    checks,
    overall:overallState(checks)
  };
}
