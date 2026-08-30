import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import { readFileSync } from "node:fs";

const env=readFileSync(".env","utf8");

function getEnv(name){
  const line=env.split(/\r?\n/).find(x=>x.startsWith(name+"="));
  return line ? line.slice(name.length+1).trim() : "";
}

const url=getEnv("EXPO_PUBLIC_SUPABASE_URL");
const key=getEnv("EXPO_PUBLIC_SUPABASE_ANON_KEY");

if(!url||!key){
  console.error("Supabase environment is not configured");
  process.exit(1);
}

const supabase=createClient(url,key,{
  realtime:{transport:ws}
});

const {data,error}=await supabase
  .from("recurring_rules")
  .select("id,name,amount,type,frequency,active")
  .limit(10);

if(error){
  console.log("LIVE_RECURRING_CHECK_FAILED");
  console.log("http:",error.status ?? "unknown");
  console.log("code:",error.code ?? "unknown");
  console.log("message:",error.message);
  process.exit(2);
}

console.log("LIVE_RECURRING_TABLE_EXISTS");
console.log("REST response:",JSON.stringify(data??[]));
